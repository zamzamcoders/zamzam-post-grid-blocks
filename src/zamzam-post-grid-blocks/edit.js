import { useBlockProps, InspectorControls } from '@wordpress/block-editor';
import { dateI18n, getSettings } from '@wordpress/date';
import { 
    PanelBody, 
    RangeControl, 
    ToggleControl, 
    Spinner, 
    SelectControl, 
    TextControl, 
    TabPanel, 
    RadioControl,
    ColorPalette,
    __experimentalSpacer as Spacer,
    __experimentalDivider as Divider,
    __experimentalToolsPanel as ToolsPanel,
    __experimentalToolsPanelItem as ToolsPanelItem,
    ToggleGroupControl,
    ToggleGroupControlOption,
    FontSizeControl,
} from '@wordpress/components';

import { __experimentalFontFamilyControl as FontFamilyControl,
    __experimentalLetterSpacingControl as LetterSpacingControl,
    __experimentalFontAppearanceControl as FontAppearanceControl,
    __experimentalTextDecorationControl as TextDecorationControl,
    __experimentalTextTransformControl as TextTransformControl,
    FontSizePicker
 } from '@wordpress/block-editor';

import { useSelect } from '@wordpress/data';
import { Fragment,useState } from '@wordpress/element';
import AsyncSelect from 'react-select/async';
import apiFetch from '@wordpress/api-fetch';

export default function Edit({ attributes, setAttributes }) {
    const blockProps = useBlockProps();
    const {
        /* Query */
        source,
        authors,
        includeCategories,
        excludeCategories,
        includeTags,
        excludeTags,
        includePosts,
        excludePosts,
        postsPerPage,
        offset,
        order,
        orderBy,
        excludeCurrent,
        disableSticky,
        excludePassword,

        /* Layout */
        layoutStyle,
        columns,
        columnGap,

        /* Elements */
        showThumbnail,
        showTitle,
        titleWords,
        showExcerpt,
        excerptWords,
        showReadMore,
        readMoreText,
        showMeta,

        /* Pagination */
        pagination,
        paginationType,
        paginationAlignment,
        showCategory,
        categoryCount,
        categoryColor,
        categoryFontSize,
        titleColor,
        titleFontSize,
        excerptColor,
        excerptFontSize,
        metaColor,
        btnColor, 
        btnBgColor,
        thumbBorderRadius,
        titleTypography = {}
    } = attributes;

    const [ openAccordion, setOpenAccordion ] = useState( '' );

    const fetchTerms = async (taxonomy, inputValue) => {
        try {
            const path = `/wp/v2/${taxonomy}?search=${inputValue}&per_page=20`;
            const results = await apiFetch({ path });
            return results.map((item) => ({
                label: item.name,
                value: item.id,
            }));
        } catch (error) {
            console.error("Fetch Terms Error:", error);
            return [];
        }
    };

    const getSelectedOptions = (type, ids, taxonomy = 'category') => {
        return useSelect((select) => {
            if (!ids || ids.length === 0) return [];
            
            let records;
            if (type === 'taxonomy') {
                records = select('core').getEntityRecords('taxonomy', taxonomy, { include: ids, per_page: -1 });
            } else if (type === 'user') {
                records = select('core').getUsers({ include: ids });
            } else {
                records = select('core').getEntityRecords('postType', source, { include: ids, per_page: -1 });
            }
            
            return records?.map(item => ({
                label: item.name || item.title?.rendered || `ID: ${item.id}`,
                value: item.id
            })) || [];
        }, [ids, source]);
    };

    const selectedAuthorOptions = getSelectedOptions('user', authors);
    const selectedCategoryOptions = getSelectedOptions('taxonomy', includeCategories, 'category');
    const selectedExcludeCategoryOptions = getSelectedOptions('taxonomy', excludeCategories, 'category');
    const selectedTagOptions = getSelectedOptions('taxonomy', includeTags, 'post_tag');
    const selectedExcludeTagOptions = getSelectedOptions('taxonomy', excludeTags, 'post_tag');
    const selectedIncludeOptions = getSelectedOptions('post', includePosts);
    const selectedExcludeOptions = getSelectedOptions('post', excludePosts);


    const currentPostId = useSelect((select) => select('core/editor')?.getCurrentPostId(), []);

    // --- Main Query ---
    const { posts, isLoading } = useSelect((select) => {
        const query = {
            per_page: postsPerPage || 5,
            _embed: true,
            order: (order || 'desc').toLowerCase(),
            orderby: orderBy || 'date',
            offset: offset || 0,
            status: 'publish'
        };

        if (disableSticky) query.ignore_sticky_posts = true;
        if (excludePassword) query.password = '';
        if (authors?.length) query.author = authors;
        if (includeCategories?.length) query.categories = includeCategories;
        if (excludeCategories?.length) query.categories_exclude = excludeCategories;
        if (includeTags?.length) query.tags = includeTags;
        if (excludeTags?.length) query.tags_exclude = excludeTags;
        if (includePosts?.length) query.include = includePosts;

        const excludeList = [...(excludePosts || [])];
        if (excludeCurrent && currentPostId) excludeList.push(currentPostId);
        if (excludeList.length) query.exclude = excludeList;

        const records = select('core').getEntityRecords('postType', source, query);
        const loading = !select('core').hasFinishedResolution('getEntityRecords', ['postType', source, query]);

        return { posts: records, isLoading: loading };
    }, [attributes, currentPostId]);

    const postTypes = useSelect((select) => select('core').getPostTypes({ per_page: -1 }) || [], []);
    const postTypeOptions = postTypes.filter(pt => pt.viewable).map(pt => ({ label: pt.name, value: pt.slug }));

    const trimWords = (text = '', limit = 20) => {
        const stripped = text.replace(/(<([^>]+)>)/gi, '');
        const words = stripped.split(/\s+/);
        return words.length <= limit ? stripped : words.slice(0, limit).join(' ') + '...';
    };

    const totalPosts = useSelect((select) => {
        if (!source) return 0;
        const records = select('core').getEntityRecords('postType', source, { status: 'publish', per_page: 100 });
        return records ? records.length : 0;
    }, [source]);

    const totalPages = Math.ceil(totalPosts / (postsPerPage || 5));

    const renderLayoutStyle1 = ( post ) => {
        const image = post._embedded?.['wp:featuredmedia']?.[0]?.source_url;
         const wpDateFormat = getSettings().formats.date; 
        const postDate = dateI18n(wpDateFormat, post.date); 

        return (
                <div 
                    key={post.id} 
                    className="zapgb-column">
                <div className="zapgb-blog-post-single">
                    <div className="inner-box">

                        {/* Image */}
                        {showThumbnail && image && (
                            <div className="post-img">
                                <img src={image} alt={post.title.rendered} />
                            </div>
                        )}

                        <div className="lower-content">
                            {/* Category */}
                            {showCategory && post._embedded?.['wp:term']?.[0] && (
                                <div className="zapgb-categories-wrap">
                                    {post._embedded['wp:term'][0]
                                        .slice(0, categoryCount) 
                                        .map((cat) => (
                                            <span key={cat.id} className="single-category">
                                                <a 
                                                    href={cat.link} 
                                                    onClick={(e) => e.preventDefault()}
                                                >
                                                    {cat.name}
                                                </a>
                                            </span>
                                        ))
                                    }
                                </div>
                            )}


                            {showTitle && (
                                <h3 className="title-post">
                                    {trimWords(post.title.rendered, titleWords)}
                                </h3>
                            )}

                            {showExcerpt && (
                                <div className="content-text">
                                    {trimWords(post.excerpt.rendered, excerptWords)}
                                </div>
                            )}


                            {showReadMore && (
                                <div className="read-more-link">
                                    <span className="readmore-link">
                                        {readMoreText?.trim() || 'Read More'}
                                    </span>
                                </div>
                            )}

                            {/* Meta */}
                            {showMeta && (
                                <ul>
                                    <li>
                                        <div className="post-date">
                                            <span>{postDate}</span>
                                        </div>
                                    </li>
                                    <li>
                                        <div className="post-author">
                                            <span>by <span>{post._embedded?.author?.[0]?.name}</span></span>
                                        </div>
                                    </li>
                                </ul>
                            )}

                        </div>
                    </div>
                </div>
            </div>
        );
    }


    const renderLayoutStyle2 = (post) => {
        const image = post._embedded?.['wp:featuredmedia']?.[0]?.source_url;
        const author = post._embedded?.author?.[0];
        const categories = post._embedded?.['wp:term']?.[0] || [];

        const wpDateFormat = getSettings().formats.date; // default WP date format
        const postDate = dateI18n(wpDateFormat, post.date); 

        return (
            <article key={post.id} className="zapgb-post-card">

                {/* Thumbnail */}
                {showThumbnail && image && (
                    <div className="zapgb-post-thumb">
                        <img src={image} alt={post.title.rendered} />

                        {categories.length > 0 && (
                            <div className="zapgb-thumb-cats">
                                <a href={categories[0].link}>
                                    {categories[0].name}
                                </a>
                            </div>
                        )}
                    </div>
                )}

                <div className="zapgb-post-body">

                    {/* Title */}
                    {showTitle && (
                        <h3 className="zapgb-post-title">
                            {trimWords(post.title.rendered, titleWords)}
                        </h3>
                    )}

                    {/* Excerpt */}
                    {showExcerpt && (
                        <div className="zapgb-post-excerpt">
                            {trimWords(post.excerpt.rendered, excerptWords)}
                        </div>
                    )}

                    {/* Meta */}
                    {showMeta && author && (
                        <div className="zapgb-post-meta">

                            <div className="zapgb-author-box">
                                <a
                                    href={author.link}
                                    className="zapgb-author-avatar"
                                >
                                    <img
                                        src={author.avatar_urls?.['48']}
                                        alt={author.name}
                                    />
                                </a>

                                <div className="zapgb-author-info">
                                    <a
                                        className="zapgb-author-name"
                                        href={author.link}
                                    >
                                        {author.name}
                                    </a>

                                    <span className="zapgb-post-date">
                                        {postDate}
                                    </span>
                                </div>
                            </div>

                        </div>
                    )}

                    {/* Read More */}
                    {showReadMore && (
                        <span className="zapgb-readmore-btn">
                            {readMoreText?.trim() || 'Read More'}
                        </span>
                    )}

                </div>
            </article>
        );
    };

    return (
        <Fragment>

            {/* Inspector */}
            <InspectorControls>
                
                <PanelBody title="Layout Styles" initialOpen={true}>
                    <SelectControl
                        label="Layout Style"
                        value={attributes.layoutStyle}
                        options={[
                            { label: 'Layout Style 1', value: 'style-1' },
                            { label: 'Layout Style 2', value: 'style-2' },
                        ]}
                        onChange={(v) => setAttributes({ layoutStyle: v })}
                    />

                    <Spacer marginY={2} />
                </PanelBody>
                <PanelBody title="Query Builder" initialOpen>

                    <SelectControl
                        label="Source (Post Type)"
                        value={source}
                        options={postTypeOptions}
                        onChange={(v) => setAttributes({ source: v })}
                    />

                    {/* Authors */}
                   <label>Include Authors</label>
                    <AsyncSelect
                        isMulti 
                        cacheOptions
                        defaultOptions
                        loadOptions={async (inputValue) => {
                            try {
                                const results = await apiFetch({
                                    path: `/wp/v2/users?search=${inputValue}&per_page=20`,
                                });

                                return results.map((user) => ({
                                    label: user.name,
                                    value: user.id,
                                }));
                            } catch (error) {
                                console.error("Author Search Error:", error);
                                return [];
                            }
                        }}
                        value={selectedAuthorOptions}
                        onChange={(selectedOptions) => {
                            setAttributes({
                                authors: selectedOptions ? selectedOptions.map(option => option.value) : [],
                            });
                        }}
                        placeholder="Search authors..."
                    />

                    <Spacer marginY={4} />

                    {/* Categories Tab System */}
                    <div className="zapgb-tab-container">
                        <label>Categories</label>
                        <TabPanel
                            className="zapgb-inspect-tabs"
                            activeClass="is-active"
                            tabs={[
                                { name: 'include', title: 'Include', className: 'tab-include' },
                                { name: 'exclude', title: 'Exclude', className: 'tab-exclude' },
                            ]}
                        >
                            {(tab) => (
                                <div style={{ marginTop: '10px' }}>
                                    {tab.name === 'include' ? (
                                        <AsyncSelect
                                            isMulti
                                            cacheOptions
                                            defaultOptions
                                            classNamePrefix="react-select"
                                            className="react-select-container"
                                            loadOptions={(inputValue) => fetchTerms('categories', inputValue)}
                                            value={selectedCategoryOptions}
                                            onChange={(selectedOptions) => {
                                                setAttributes({
                                                    includeCategories: selectedOptions ? selectedOptions.map(o => o.value) : [],
                                                });
                                            }}
                                            placeholder="Include Categories..."
                                        />
                                    ) : (
                                        <AsyncSelect
                                            isMulti
                                            cacheOptions
                                            defaultOptions
                                            classNamePrefix="react-select"
                                            className="react-select-container"
                                            loadOptions={(inputValue) => fetchTerms('categories', inputValue)}
                                            value={selectedExcludeCategoryOptions} 
                                            onChange={(selectedOptions) => {
                                                setAttributes({
                                                    excludeCategories: selectedOptions ? selectedOptions.map(o => o.value) : [],
                                                });
                                            }}
                                            placeholder="Exclude Categories..."
                                        />
                                    )}
                                </div>
                            )}
                        </TabPanel>
                    </div>

                    <Spacer marginY={4} />

                    {/* Tags Tab System */}
                    <div className="zapgb-tab-container">
                        <label>Tags</label>
                        <TabPanel
                            className="zapgb-inspect-tabs"
                            activeClass="is-active"
                            tabs={[
                                { name: 'include', title: 'Include' },
                                { name: 'exclude', title: 'Exclude' },
                            ]}
                        >
                            {(tab) => (
                                <div style={{ marginTop: '10px' }}>
                                    {tab.name === 'include' ? (
                                        <AsyncSelect
                                            isMulti
                                            cacheOptions
                                            defaultOptions
                                            classNamePrefix="react-select"
                                            className="react-select-container"
                                            loadOptions={(inputValue) => fetchTerms('tags', inputValue)}
                                            value={selectedTagOptions}
                                            onChange={(selectedOptions) => {
                                                setAttributes({
                                                    includeTags: selectedOptions ? selectedOptions.map(o => o.value) : [],
                                                });
                                            }}
                                            placeholder="Include Tags..."
                                        />
                                    ) : (
                                        <AsyncSelect
                                            isMulti
                                            cacheOptions
                                            defaultOptions
                                            classNamePrefix="react-select"
                                            className="react-select-container"
                                            loadOptions={(inputValue) => fetchTerms('tags', inputValue)}
                                            value={selectedExcludeTagOptions} 
                                            onChange={(selectedOptions) => {
                                                setAttributes({
                                                    excludeTags: selectedOptions ? selectedOptions.map(o => o.value) : [],
                                                });
                                            }}
                                            placeholder="Exclude Tags..."
                                        />
                                    )}
                                </div>
                            )}
                        </TabPanel>
                    </div>

                    <Spacer marginY={4} />

                   
                    <label>Include Posts</label>
                    <AsyncSelect
                        isMulti
                        cacheOptions
                        defaultOptions
                        loadOptions={async (inputValue) => {
                            try {
                                const restBase = postTypes.find(pt => pt.slug === source)?.rest_base || 'posts';
                                
                                const searchPath = inputValue 
                                    ? `/wp/v2/${restBase}?search=${inputValue}&per_page=20` 
                                    : `/wp/v2/${restBase}?per_page=20`;

                                const results = await apiFetch({
                                    path: searchPath,
                                });

                                return results.map((post) => ({
                                    label: post.title?.rendered || `(ID: ${post.id})`,
                                    value: post.id,
                                }));
                            } catch (error) {
                                console.error("Search Error:", error);
                                return [];
                            }
                        }}
                        value={selectedIncludeOptions} 
                        onChange={(selectedOptions) => {
                            setAttributes({
                                includePosts: selectedOptions ? selectedOptions.map(option => option.value) : [],
                            });
                        }}
                        placeholder="Search posts..."
                    />

                    <Spacer marginY={4} />

                    <label>Exclude Posts</label>
                    <AsyncSelect
                        isMulti
                        cacheOptions
                        defaultOptions
                        loadOptions={async (inputValue) => {
                            try {
                                const restBase = postTypes.find(pt => pt.slug === source)?.rest_base || 'posts';

                                const path = inputValue 
                                    ? `/wp/v2/${restBase}?search=${inputValue}&per_page=20` 
                                    : `/wp/v2/${restBase}?per_page=20`;

                                const results = await apiFetch({ path });

                                return results.map((post) => ({
                                    label: post.title?.rendered || `(ID: ${post.id})`,
                                    value: post.id,
                                }));
                            } catch (error) {
                                console.error("Exclude Search Error:", error);
                                return [];
                            }
                        }}
                        value={selectedExcludeOptions}
                        onChange={(selectedOptions) => {
                            setAttributes({
                                excludePosts: selectedOptions ? selectedOptions.map(option => option.value) : [],
                            });
                        }}
                        placeholder="Search posts to exclude..."
                    />

                    <Spacer marginY={4} />

                    <RangeControl 
                        label="Offset" 
                        min={0} max={200} 
                        value={offset} 
                        onChange={(v) => setAttributes({ offset: v })} 
                    />

                    <RangeControl
                        label="Posts Per Page"
                        min={-1}
                        max={100}
                        value={postsPerPage}
                        onChange={(v) => setAttributes({ postsPerPage: v })}
                    />

                    <SelectControl
                        label="Order By"
                        value={orderBy}
                        options={[
                            { label: 'Date', value: 'date' },
                            { label: 'Title', value: 'title' },
                            { label: 'Random', value: 'rand' },
                        ]}
                        onChange={(v) =>
                            setAttributes({ orderBy: v })
                        }
                    />

                    <SelectControl
                        label="Order"
                        value={order}
                        options={[
                            { label: 'DESC', value: 'DESC' },
                            { label: 'ASC', value: 'ASC' },
                        ]}
                        onChange={(v) =>
                            setAttributes({ order: v })
                        }
                    />

                    <ToggleControl 
                        label="Exclude Current Post" 
                        checked={excludeCurrent} 
                        onChange={(v) => setAttributes({ excludeCurrent: v })}
                    /> 
                    <ToggleControl 
                        label="Disable Sticky Posts" 
                        checked={disableSticky} 
                        onChange={(v) => setAttributes({ disableSticky: v })} 
                    /> 
                    <ToggleControl 
                        label="Exclude Password Protected" 
                        checked={excludePassword} 
                        onChange={(v) => setAttributes({ excludePassword: v })} 
                    />

                    <Spacer marginY={4} />
                    

                </PanelBody>

                <PanelBody title="Layout Settings" initialOpen={true}>
                    
                    <RangeControl
                        label="Columns"
                        min={1} max={10}
                        value={columns}
                        onChange={(v) => setAttributes({ columns: v })}
                    />
                    <RangeControl
                        label="Column Gap"
                        min={0} max={50}
                        value={columnGap}
                        onChange={(v) => setAttributes({ columnGap: v })}
                    />

                    <Divider />

                    {[
                        { id: 'category', label: 'Category Settings' },
                        { id: 'thumbnail', label: 'Thumbnail Settings' },
                        { id: 'title', label: 'Title Settings' },
                        { id: 'excerpt', label: 'Excerpt Settings' },
                        { id: 'meta', label: 'Meta Settings' },
                        { id: 'readmore', label: 'Read More Button' }
                    ].map( ( section ) => (
                        <div key={section.id} className={`post-grid-pro-accordion ${ openAccordion === section.id ? 'is-open' : '' }`}>
                            
                            <div 
                                className="post-grid-accordion-header" 
                                onClick={() => setOpenAccordion( openAccordion === section.id ? '' : section.id )}
                            >
                                <span className="label-text">{section.label}</span>
                                <span className={`accordion-icon dashicons ${ openAccordion === section.id ? 'dashicons-arrow-up-alt2' : 'dashicons-arrow-down-alt2' }`}></span>
                            </div>

                            
                            { openAccordion === section.id && (
                                <div className="post-grid-accordion-box">
                                   

                                    <TabPanel
                                    className="post-grid-tab-panel"
                                    activeClass="is-active"
                                    tabs={[
                                        { name: 'general', title: 'General' },
                                        { name: 'style', title: 'Style' },
                                    ]}
                                >
                                    {(tab) => (
                                        <div className={`tab-content-area-${tab.name} post-grid-inner-content`}>

                                            {/* ================= CATEGORY ================= */}
                                            {section.id === 'category' && tab.name === 'general' && (
                                                <>
                                                    <ToggleControl
                                                        label="Show Categories"
                                                        checked={showCategory}
                                                        onChange={(v) => setAttributes({ showCategory: v })}
                                                    />

                                                    {showCategory && (
                                                        <RangeControl
                                                            label="Number of Categories"
                                                            min={1}
                                                            max={5}
                                                            value={categoryCount}
                                                            onChange={(v) => setAttributes({ categoryCount: v })}
                                                        />
                                                    )}
                                                </>
                                            )}

                                            {section.id === 'category' && tab.name === 'style' && (
                                                <div className="post-grid-style-controls">
                                                    <p><strong>Category Color</strong></p>
                                                    <ColorPalette
                                                        value={categoryColor}
                                                        onChange={(v) => setAttributes({ categoryColor: v })}
                                                    />

                                                </div>
                                            )}

                                            {/* ================= THUMBNAIL ================= */}
                                            {section.id === 'thumbnail' && tab.name === 'general' && (
                                                <ToggleControl
                                                    label="Show Thumbnail"
                                                    checked={showThumbnail}
                                                    onChange={(v) => setAttributes({ showThumbnail: v })}
                                                />
                                            )}

                                            {section.id === 'thumbnail' && tab.name === 'style' && (
                                                <RangeControl
                                                    label="Border Radius"
                                                    min={0}
                                                    max={50}
                                                    value={thumbBorderRadius}
                                                    onChange={(v) => setAttributes({ thumbBorderRadius: v })}
                                                />
                                            )}

                                            {/* ================= TITLE ================= */}
                                            {section.id === 'title' && tab.name === 'general' && (
                                                <>
                                                    <ToggleControl
                                                        label="Show Title"
                                                        checked={showTitle}
                                                        onChange={(v) => setAttributes({ showTitle: v })}
                                                    />

                                                    {showTitle && (
                                                        <RangeControl
                                                            label="Title Words"
                                                            min={3}
                                                            max={50}
                                                            value={titleWords}
                                                            onChange={(v) => setAttributes({ titleWords: v })}
                                                        />
                                                    )}
                                                </>
                                            )}

                                            {section.id === 'title' && tab.name === 'style' && (
                                                <div className="post-grid-style-controls">
                                                    <p><strong>Title Color</strong></p>
                                                    <ColorPalette
                                                        value={titleColor}
                                                        onChange={(v) => setAttributes({ titleColor: v })}
                                                    />
                                                </div>
                                            )}

                                            {/* ================= EXCERPT ================= */}
                                            {section.id === 'excerpt' && tab.name === 'general' && (
                                                <>
                                                    <ToggleControl
                                                        label="Show Excerpt"
                                                        checked={showExcerpt}
                                                        onChange={(v) => setAttributes({ showExcerpt: v })}
                                                    />

                                                    {showExcerpt && (
                                                        <RangeControl
                                                            label="Excerpt Words"
                                                            min={5}
                                                            max={100}
                                                            value={excerptWords}
                                                            onChange={(v) => setAttributes({ excerptWords: v })}
                                                        />
                                                    )}
                                                </>
                                            )}

                                            {section.id === 'excerpt' && tab.name === 'style' && (
                                                <div className="post-grid-style-controls">
                                                    <p><strong>Excerpt Color</strong></p>
                                                    <ColorPalette
                                                        value={excerptColor}
                                                        onChange={(v) => setAttributes({ excerptColor: v })}
                                                    />

                                                    {/* <FontSizeControl
                                                        label="Font Size"
                                                        value={excerptFontSize}
                                                        onChange={(v) => setAttributes({ excerptFontSize: v })}
                                                    /> */}
                                                </div>
                                            )}

                                            {/* ================= META ================= */}
                                            {section.id === 'meta' && tab.name === 'general' && (
                                                <ToggleControl
                                                    label="Show Meta"
                                                    checked={showMeta}
                                                    onChange={(v) => setAttributes({ showMeta: v })}
                                                />
                                            )}

                                            {section.id === 'meta' && tab.name === 'style' && (
                                                <ColorPalette
                                                    value={metaColor}
                                                    onChange={(v) => setAttributes({ metaColor: v })}
                                                />
                                            )}

                                            {/* ================= READ MORE ================= */}
                                            {section.id === 'readmore' && tab.name === 'general' && (
                                                <>
                                                    <ToggleControl
                                                        label="Show Read More"
                                                        checked={showReadMore}
                                                        onChange={(v) => setAttributes({ showReadMore: v })}
                                                    />

                                                    {showReadMore && (
                                                        <TextControl
                                                            label="Button Text"
                                                            value={readMoreText}
                                                            onChange={(v) => setAttributes({ readMoreText: v })}
                                                        />
                                                    )}
                                                </>
                                            )}

                                            {section.id === 'readmore' && tab.name === 'style' && (
                                                <div className="post-grid-style-controls">
                                                    <p><strong>Button Color</strong></p>
                                                    <ColorPalette
                                                        value={btnColor}
                                                        onChange={(v) => setAttributes({ btnColor: v })}
                                                    />

                                                    <p><strong>Button Background</strong></p>
                                                    <ColorPalette
                                                        value={btnBgColor}
                                                        onChange={(v) => setAttributes({ btnBgColor: v })}
                                                    />
                                                </div>
                                            )}

                                        </div>
                                    )}
                                </TabPanel>

                                </div>
                            )}
                        </div>
                    ))}
                </PanelBody>

                <PanelBody title="Pagination Settings" initialOpen={false}>
                    <ToggleControl
                        label="Enable Pagination/Load More"
                        checked={pagination}
                        onChange={(v) => setAttributes({ pagination: v })}
                    />
                    
                    {pagination && (
                        <>
                            <RadioControl
                                label="Display Type"
                                selected={paginationType}
                                options={[
                                    { label: 'Numeric Pagination', value: 'numeric' },
                                    { label: 'Load More Button', value: 'load_more' },
                                ]}
                                onChange={(v) => setAttributes({ paginationType: v })}
                            />

                            <SelectControl
                                label="Alignment"
                                value={paginationAlignment}
                                options={[
                                    { label: 'Left', value: 'left' },
                                    { label: 'Center', value: 'center' },
                                    { label: 'Right', value: 'right' },
                                ]}
                                onChange={(v) => setAttributes({ paginationAlignment: v })}
                            />
                        </>
                    )}
                </PanelBody>
            </InspectorControls>

            <div {...blockProps}>

                <div className="zapgb-con">
                    <div 
                        className="zapgb-row" 
                        style={{
                            display: 'grid',
                            gridTemplateColumns: `repeat(${columns}, 1fr)`,
                            gap: `${columnGap}px`
                        }}>

                        {isLoading && <Spinner />}

                        {!isLoading && posts?.map((post) => {

                            if ( layoutStyle === 'style-2') {
                                return renderLayoutStyle2(post);
                            } else if ( layoutStyle === 'style-1') {

                                return renderLayoutStyle1(post);
                            }
                        })}

                    </div>
                </div>

                {!isLoading && pagination && (
                    <div className="zapgb-lg-12">
                        <div 
                            className="zapgb-pagination-wrapper" 
                            style={{ 
                                display: 'flex', 
                                justifyContent: paginationAlignment === 'center' ? 'center' : (paginationAlignment === 'right' ? 'flex-end' : 'flex-start')
                            }}
                        >
                            {paginationType === 'numeric' && totalPages > 1 && (
                                <div className="pagination zapgb-styled-pagination" style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                                    
                                    <span className="prev page-numbers">
                                        <span className="dashicons dashicons-arrow-left-alt2"></span>
                                    </span>

                                    {[...Array(totalPages)].map((_, index) => (
                                        <span key={index} className={index === 0 ? 'current page-numbers' : 'page-numbers'}>
                                            {index + 1}
                                        </span>
                                    ))}

                                    <span className="next page-numbers">
                                        <span className="dashicons dashicons-arrow-right-alt2"></span>
                                    </span>
                                </div>
                            )}

                            {paginationType === 'load_more' && (
                                <div className="zapgb-load-more-wrap">
                                    <button className="zapgb-load-more-btn">
                                        Load More
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>
                )}

            </div>
        </Fragment>
    );
}