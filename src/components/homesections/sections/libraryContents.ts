import type { Api } from '@jellyfin/sdk/lib/api';
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models/base-item-dto';
import { BaseItemKind } from '@jellyfin/sdk/lib/generated-client/models/base-item-kind';
import { CollectionType } from '@jellyfin/sdk/lib/generated-client/models/collection-type';
import { ImageType } from '@jellyfin/sdk/lib/generated-client/models/image-type';
import { ItemFields } from '@jellyfin/sdk/lib/generated-client/models/item-fields';
import { ItemSortBy } from '@jellyfin/sdk/lib/generated-client/models/item-sort-by';
import { SortOrder } from '@jellyfin/sdk/lib/generated-client/models/sort-order';
import { getLibraryApi } from '@jellyfin/sdk/lib/utils/api/library-api';
import escapeHtml from 'escape-html';
import type { ApiClient } from 'jellyfin-apiclient';

import cardBuilder from 'components/cardbuilder/cardBuilder';
import { getPortraitShape, getSquareShape } from 'components/cardbuilder/utils/shape';
import layoutManager from 'components/layoutManager';
import { appRouter } from 'components/router/appRouter';
import globalize from 'lib/globalize';
import ServerConnections from 'lib/jellyfin-apiclient/ServerConnections';
import type { UserSettings } from 'scripts/settings/userSettings';

import { getReadableFolderName } from '../utils/folderName';

import type { SectionContainerElement } from './section';

/** Keeps the home page responsive for very large libraries. The section title links to the full library. */
const MAX_ITEMS = 500;

/** Number of items inside of a folder to check for a poster. */
const MAX_COVER_CANDIDATES = 20;

const SORT_SETTING_KEY = 'homeLibrarySort';

const EXCLUDED_VIEW_TYPES: (string | null | undefined)[] = [
    CollectionType.Boxsets,
    CollectionType.Folders,
    CollectionType.Livetv,
    CollectionType.Playlists
];

const SORT_OPTIONS = [
    { value: ItemSortBy.SortName, label: 'Name', order: SortOrder.Ascending },
    { value: ItemSortBy.DateCreated, label: 'OptionDateAdded', order: SortOrder.Descending },
    { value: ItemSortBy.PremiereDate, label: 'OptionReleaseDate', order: SortOrder.Descending }
];

const getSortOption = (value?: string | null) => (
    SORT_OPTIONS.find(option => option.value === value) ?? SORT_OPTIONS[0]
);

const normalize = (value: string) => value.trim().toLocaleLowerCase();

/** Gives a folder a readable name and, if it has no image of its own, the poster of an item inside of it. */
async function decorateFolder(api: Api, userId: string, folder: BaseItemDto): Promise<BaseItemDto> {
    const decorated = {
        ...folder,
        Name: getReadableFolderName(folder.Name ?? '')
    };

    if (folder.ImageTags?.Primary) return decorated;

    try {
        const { data } = await getLibraryApi(api).getItems({
            userId,
            parentId: folder.Id,
            recursive: true,
            imageTypes: [ ImageType.Primary ],
            sortBy: [ ItemSortBy.SortName ],
            fields: [ ItemFields.PrimaryImageAspectRatio ],
            limit: MAX_COVER_CANDIDATES,
            enableTotalRecordCount: false
        });
        // Items without a real poster use a wide video frame instead, so prefer portrait images
        const candidates = data.Items ?? [];
        const cover = candidates.find(item => (item.PrimaryImageAspectRatio ?? 1) < 1) ?? candidates[0];

        if (cover?.Id && cover.ImageTags?.Primary) {
            decorated.ParentPrimaryImageItemId = cover.Id;
            decorated.ParentPrimaryImageTag = cover.ImageTags.Primary;
        }
    } catch (err) {
        console.warn('[libraryContents] failed to load folder cover', err);
    }

    return decorated;
}

async function fetchContents(apiClient: ApiClient, view: BaseItemDto, sort: string) {
    const api = ServerConnections.getApi(apiClient.serverId());
    const userId = apiClient.getCurrentUserId();
    const { value, order } = getSortOption(sort);

    if (!api) throw new Error('[libraryContents] no api instance available');

    const { data } = await getLibraryApi(api).getItems({
        userId,
        parentId: view.Id,
        sortBy: value === ItemSortBy.SortName ? [ value ] : [ value, ItemSortBy.SortName ],
        sortOrder: value === ItemSortBy.SortName ? [ order ] : [ order, SortOrder.Ascending ],
        fields: [ ItemFields.ChildCount, ItemFields.OriginalTitle, ItemFields.PrimaryImageAspectRatio ],
        imageTypeLimit: 1,
        enableImageTypes: [ ImageType.Primary, ImageType.Backdrop, ImageType.Thumb ],
        limit: MAX_ITEMS
    });

    const items = data.Items ?? [];
    const isFolder = (item: BaseItemDto) => item.Type === BaseItemKind.Folder;
    const folders = await Promise.all(
        items
            // Empty folders have nothing to watch
            .filter(item => isFolder(item) && item.ChildCount !== 0)
            .map(item => decorateFolder(api, userId, item))
    );

    return [ ...folders, ...items.filter(item => !isFolder(item)) ];
}

function getContentsHtml(view: BaseItemDto, items: BaseItemDto[]) {
    return cardBuilder.getCardsHtml({
        items,
        shape: view.CollectionType === CollectionType.Music ? getSquareShape(false) : getPortraitShape(false),
        context: 'home',
        showTitle: true,
        showYear: true,
        centerText: true,
        overlayText: false,
        overlayPlayButton: true,
        showChildCountIndicator: true,
        showUnplayedIndicator: false,
        allowBottomPadding: true,
        lazy: true,
        lines: 2
    });
}

function getSectionHtml(view: BaseItemDto, sort: string) {
    const name = escapeHtml(view.Name ?? '');
    let html = '<div class="homeLibraryHeader padded-left padded-right">';

    if (layoutManager.tv) {
        html += `<h2 class="sectionTitle sectionTitle-cards">${name}</h2>`;
    } else {
        html += `<a is="emby-linkbutton" href="${escapeHtml(appRouter.getRouteUrl(view))}" class="more button-flat button-flat-mini sectionTitleTextButton">`;
        html += `<h2 class="sectionTitle sectionTitle-cards">${name}</h2>`;
        html += '<span class="material-icons chevron_right" aria-hidden="true"></span>';
        html += '</a>';

        const searchLabel = escapeHtml(globalize.translate('Search'));
        const sortLabel = escapeHtml(globalize.translate('LabelSortBy'));
        html += '<div class="homeLibraryTools">';
        html += `<input type="search" class="homeLibraryControl homeLibraryFilter" placeholder="${searchLabel}" aria-label="${searchLabel}: ${name}" autocomplete="off">`;
        html += `<select class="homeLibraryControl homeLibrarySort" aria-label="${sortLabel}">`;
        for (const option of SORT_OPTIONS) {
            html += `<option value="${option.value}"${option.value === sort ? ' selected' : ''}>${escapeHtml(globalize.translate(option.label))}</option>`;
        }
        html += '</select></div>';
    }

    html += '</div>';
    html += `<div is="emby-itemscontainer" class="itemsContainer padded-left padded-right vertical-wrap focuscontainer-x" data-monitor="videoplayback,markplayed" data-parentid="${view.Id}"></div>`;
    html += '<p class="homeLibraryEmpty padded-left padded-right hide" role="status"></p>';

    return html;
}

function renderLibrary(elem: HTMLElement, apiClient: ApiClient, view: BaseItemDto, userSettings: UserSettings) {
    let sort: string = getSortOption(userSettings.get(SORT_SETTING_KEY, false)).value;
    let items: BaseItemDto[] = [];
    let requestId = 0;

    elem.innerHTML = getSectionHtml(view, sort);

    const itemsContainer = elem.querySelector<SectionContainerElement & HTMLElement & {
        refreshItems: () => Promise<void>
        afterRefresh: () => void
    }>('.itemsContainer');
    if (!itemsContainer) return;

    const filterInput = elem.querySelector<HTMLInputElement>('.homeLibraryFilter');
    const emptyMessage = elem.querySelector<HTMLElement>('.homeLibraryEmpty');

    const applyFilter = () => {
        const term = normalize(filterInput?.value ?? '');
        let visibleCount = 0;

        // Cards are toggled instead of rendered again so posters do not flicker while typing
        itemsContainer.querySelectorAll<HTMLElement>('.card').forEach((card, index) => {
            const { Name, OriginalTitle, ProductionYear } = items[index] ?? {};
            const isVisible = !term
                || [ Name, OriginalTitle, ProductionYear?.toString() ].some(value => value && normalize(value).includes(term));
            card.classList.toggle('hide', !isVisible);
            if (isVisible) visibleCount++;
        });

        if (emptyMessage) {
            emptyMessage.classList.toggle('hide', visibleCount > 0);
            emptyMessage.textContent = term ?
                globalize.translate('SearchResultsEmpty', filterInput?.value.trim()) :
                globalize.translate('MessageNothingHere');
        }
    };

    itemsContainer.fetchData = async () => {
        const currentRequest = ++requestId;
        const result = await fetchContents(apiClient, view, sort);
        // Ignore responses that were overtaken by a newer sort order
        if (currentRequest === requestId) items = result;
        return items;
    };
    itemsContainer.getItemsHtml = () => getContentsHtml(view, items);
    itemsContainer.afterRefresh = applyFilter;

    filterInput?.addEventListener('input', applyFilter);
    elem.querySelector('.homeLibrarySort')?.addEventListener('change', e => {
        sort = (e.target as HTMLSelectElement).value;
        userSettings.set(SORT_SETTING_KEY, sort, false);
        itemsContainer.refreshItems().catch(err => {
            console.error('[libraryContents] failed to sort library', err);
        });
    });
}

/** Shows everything that is directly inside of each library, the same way it is organized on disk. */
export function loadLibraryContents(
    elem: HTMLElement,
    apiClient: ApiClient,
    userViews: BaseItemDto[],
    userSettings: UserSettings
) {
    elem.classList.remove('verticalSection');

    for (const view of userViews) {
        if (!view.Id || EXCLUDED_VIEW_TYPES.includes(view.CollectionType)) continue;

        const section = document.createElement('div');
        section.classList.add('verticalSection', 'homeLibrary');
        elem.appendChild(section);
        renderLibrary(section, apiClient, view, userSettings);
    }
}
