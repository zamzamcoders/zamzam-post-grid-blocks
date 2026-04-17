<?php
/**
 * Dynamic Block Render for Zamzam Post Grid Blocks
 */

if ( ! defined( 'ABSPATH' ) ) {
    exit;
}

// Make sure $attributes is always array
$zapgb_atts  = wp_parse_args(
    (array) ($attributes ?? []),
    [
        'source'            => 'post',
        'authors'           => [],
        'includeCategories' => [],
        'excludeCategories' => [],
        'includeTags'       => [],
        'excludeTags'       => [],
        'includePosts'      => [],
        'excludePosts'      => [],
        'postsPerPage'      => 6,
        'offset'            => 0,
        'order'             => 'DESC',
        'orderBy'           => 'date',
        'excludeCurrent'    => false,
        'disableSticky'     => false,
        'excludePassword'   => false,
        'columns'           => 3,
        'columnGap'         => 20,
        'showThumbnail'     => true,
        'showTitle'         => true,
        'titleWords'        => 10,
        'showExcerpt'       => true,
        'excerptWords'      => 20,
        'showReadMore'      => true,
        'readMoreText'      => 'Read More',
        'showMeta'          => true,
        'pagination'        => false,
        'paginationType'    => 'numeric',
        'layout'            => 'grid',    
        'layoutStyle'       => 'style-1',
        'showCategory'      => true,
        'categoryCount'     => 2,
    ]
);

$zapgb_atts['authors']           = array_map('intval', (array) $zapgb_atts['authors']);
$zapgb_atts['includeCategories'] = array_map('intval', (array) $zapgb_atts['includeCategories']);
$zapgb_atts['excludeCategories'] = array_map('intval', (array) $zapgb_atts['excludeCategories']);
$zapgb_atts['includeTags']       = array_map('intval', (array) $zapgb_atts['includeTags']);
$zapgb_atts['excludeTags']       = array_map('intval', (array) $zapgb_atts['excludeTags']);
$zapgb_atts['includePosts']      = array_map('intval', (array) $zapgb_atts['includePosts']);
$zapgb_atts['excludePosts']      = array_map('intval', (array) $zapgb_atts['excludePosts']);

$zapgb_paged         = get_query_var('paged') ? get_query_var('paged') : 1;
$zapgb_posts_per_page = intval($zapgb_atts['postsPerPage']);
$zapgb_manual_offset  = intval($zapgb_atts['offset']);
$zapgb_current_offset = $zapgb_manual_offset + ( ($zapgb_paged - 1) * $zapgb_posts_per_page );


$zapgb_id_args = [
    'post_type'           => sanitize_key($zapgb_atts['source']),
    'post_status'         => 'publish',
    'posts_per_page'      => -1,
    'fields'              => 'ids',
    'order'               => strtoupper($zapgb_atts['order']),
    'orderby'             => sanitize_key($zapgb_atts['orderBy']),
    'ignore_sticky_posts' => !empty($zapgb_atts['disableSticky']) ? 1 : 0,
];

if (!empty($zapgb_atts['authors'])) {
    $zapgb_id_args['author__in'] = $zapgb_atts['authors'];
}

if (!empty($zapgb_atts['includeCategories'])) {
    $zapgb_id_args['category__in'] = $zapgb_atts['includeCategories'];
}
if (!empty($zapgb_atts['excludeCategories'])) {
    $zapgb_id_args['category__not_in'] = $zapgb_atts['excludeCategories'];
}

if (!empty($zapgb_atts['includeTags'])) {
    $zapgb_id_args['tag__in'] = $zapgb_atts['includeTags'];
}
if (!empty($zapgb_atts['excludeTags'])) {
    $zapgb_id_args['tag__not_in'] = $zapgb_atts['excludeTags'];
}

if (!empty($zapgb_atts['includePosts'])) {
    $zapgb_id_args['post__in'] = $zapgb_atts['includePosts'];
}


if ($zapgb_atts['excludePassword']) {
    $zapgb_id_args['has_password'] = false;
}

$zapgb_all_post_ids = get_posts($zapgb_id_args);

$zapgb_exclude_posts = (array) ($zapgb_atts['excludePosts'] ?? []);
if (!empty($zapgb_atts['excludeCurrent']) && is_singular()) {
    $zapgb_exclude_posts[] = get_the_ID();
}

$zapgb_filtered_ids = array_values(array_diff($zapgb_all_post_ids, $zapgb_exclude_posts));

$zapgb_paged_ids = array_slice($zapgb_filtered_ids, $zapgb_current_offset, $zapgb_posts_per_page);

$zapgb_query_args = [
    'post_type'      => sanitize_key($zapgb_atts['source']),
    'post_status'    => 'publish',
    'posts_per_page' => count($zapgb_paged_ids),
    'post__in'       => $zapgb_paged_ids,
    'orderby'        => 'post__in',
    'ignore_sticky_posts' => !empty($zapgb_atts['disableSticky']) ? 1 : 0,
];

$zapgb_query = new WP_Query($zapgb_query_args);

$zapgb_total_posts = count($zapgb_filtered_ids);
$zapgb_total_pages = ceil($zapgb_total_posts / $zapgb_posts_per_page);

ob_start();
?>

<div class="zapgb-dynamic-grid" data-atts="<?php echo esc_attr(wp_json_encode($zapgb_atts)); ?>">
    <div class="zapgb-row" style="
        display:grid;
        grid-template-columns:repeat(<?php echo intval($zapgb_atts['columns']); ?>,1fr);
        gap:<?php echo intval($zapgb_atts['columnGap']); ?>px;
    ">
        <?php if ($zapgb_query->have_posts()) : ?>
            <?php while ($zapgb_query->have_posts()) : $zapgb_query->the_post(); 

            $zapgb_current_layout = $zapgb_atts['layout']; 
            $zapgb_current_style  = $zapgb_atts['layoutStyle'];

            if ( $zapgb_current_style  == 'style-1') {
            ?>
                <article class="zapgb-blog-post-single">
                    <div class="inner-box">

                        <?php if ($zapgb_atts['showThumbnail'] && has_post_thumbnail()) : ?>
                            <div class="post-img">
                                <a href="<?php the_permalink(); ?>">
                                    <?php the_post_thumbnail('medium'); ?>
                                </a>
                            </div>
                        <?php endif; ?>

                        <div class="lower-content">
                        <?php 
                            if ($zapgb_atts['showCategory']) : 
                                $zapgb_categories = get_the_category();
                                if (!empty($zapgb_categories)) : 
                                    // Slice the categories array based on categoryCount attribute
                                    $zapgb_display_categories = array_slice($zapgb_categories, 0, intval($zapgb_atts['categoryCount']));
                                    ?>
                                    <div class="zapgb-categories-wrap">
                                        <?php foreach ($zapgb_display_categories as $cat) : ?>
                                            <span class="single-category">
                                                <a href="<?php echo esc_url(get_category_link($cat->term_id)); ?>">
                                                    <?php echo esc_html($cat->name); ?>
                                                </a>
                                            </span>
                                        <?php endforeach; ?>
                                    </div>
                                <?php endif; 
                            endif; ?>
                            <?php if ($zapgb_atts['showTitle']) : ?>
                                <h3 class="title-post">
                                    <a href="<?php the_permalink(); ?>">
                                        <?php echo esc_html(wp_trim_words(get_the_title(), $zapgb_atts['titleWords'])); ?>
                                    </a>
                                </h3>
                            <?php endif; ?>

                            <?php if ($zapgb_atts['showExcerpt']) : ?>
                                <div class="content-text">
                                    <?php echo esc_html(wp_trim_words(get_the_excerpt(), $zapgb_atts['excerptWords'])); ?>
                                </div>
                            <?php endif; ?>

                            <?php if ($zapgb_atts['showReadMore']) : ?>
                                <div class="read-more-link">
                                    <a href="<?php the_permalink(); ?>" class="readmore-link">
                                        <?php echo esc_html($zapgb_atts['readMoreText']); ?>
                                    </a>
                                </div>
                            <?php endif; ?>

                            <?php if ($zapgb_atts['showMeta']) : ?>
                            <ul class="zapgb-meta">
                                <li>
                                    <div class="post-date">
                                        <span>
                                            <a href="<?php echo esc_url(get_day_link(
                                                get_the_time('Y'),
                                                get_the_time('m'),
                                                get_the_time('d')
                                            )); ?>">
                                                <?php echo esc_html(get_the_date()); ?>
                                            </a>
                                        </span>
                                    </div>
                                </li>

                                <li>
                                    <div class="post-author">
                                        <span>
                                            by 
                                            <a href="<?php echo esc_url(get_author_posts_url(get_the_author_meta('ID'))); ?>">
                                                <?php echo esc_html(get_the_author()); ?>
                                            </a>
                                        </span>
                                    </div>
                                </li>
                            </ul>
                        <?php endif; ?>


                        </div>
                    </div>
                </article>
                <?php } else { ?>
                <article class="zapgb-post-card">

                    <?php if ($zapgb_atts['showThumbnail'] && has_post_thumbnail()) : ?>
                        <div class="zapgb-post-thumb">
                            <a href="<?php the_permalink(); ?>">
                                <?php the_post_thumbnail('medium_large'); ?>
                            </a>

                            <?php 
                            $zapgb_categories = get_the_category();
                            if (!empty($zapgb_categories)) : ?>
                                <div class="zapgb-thumb-cats">
                                    <a href="<?php echo esc_url(get_category_link($zapgb_categories[0]->term_id)); ?>">
                                        <?php echo esc_html($zapgb_categories[0]->name); ?>
                                    </a>
                                </div>
                            <?php endif; ?>
                        </div>
                    <?php endif; ?>

                    <div class="zapgb-post-body">

                        <?php if ($zapgb_atts['showTitle']) : ?>
                            <h3 class="zapgb-post-title">
                                <a href="<?php the_permalink(); ?>">
                                    <?php echo esc_html(wp_trim_words(get_the_title(), $zapgb_atts['titleWords'])); ?>
                                </a>
                            </h3>
                        <?php endif; ?>

                        <?php if ($zapgb_atts['showExcerpt']) : ?>
                            <div class="zapgb-post-excerpt">
                                <?php echo esc_html(wp_trim_words(get_the_excerpt(), $zapgb_atts['excerptWords'])); ?>
                            </div>
                        <?php endif; ?>

                        <?php if ($zapgb_atts['showMeta']) : ?>
                            <div class="zapgb-post-meta">

                                <div class="zapgb-author-box">
                                    <a href="<?php echo esc_url(get_author_posts_url(get_the_author_meta('ID'))); ?>"
                                    class="zapgb-author-avatar">
                                        <?php echo get_avatar(get_the_author_meta('ID'), 36); ?>
                                    </a>

                                    <div class="zapgb-author-info">
                                        <a class="zapgb-author-name"
                                        href="<?php echo esc_url(get_author_posts_url(get_the_author_meta('ID'))); ?>">
                                            <?php echo esc_html(get_the_author()); ?>
                                        </a>

                                        <a class="zapgb-post-date"
                                        href="<?php echo esc_url(get_day_link(
                                            get_the_time('Y'),
                                            get_the_time('m'),
                                            get_the_time('d')
                                        )); ?>">
                                            <?php echo esc_html(get_the_date()); ?>
                                        </a>
                                    </div>
                                </div>

                            </div>
                        <?php endif; ?>

                        <?php if ($zapgb_atts['showReadMore']) : ?>
                            <a href="<?php the_permalink(); ?>" class="zapgb-readmore-btn">
                                <?php echo esc_html($zapgb_atts['readMoreText']); ?>
                            </a>
                        <?php endif; ?>

                    </div>
                </article>

                <?php } ?>
            <?php endwhile; wp_reset_postdata(); ?>
        <?php else : ?>
            <p>No posts found.</p>
        <?php endif; ?>
    </div>

    <?php if ( $zapgb_atts['pagination'] && $zapgb_total_pages > 1 ) : ?>
        <div class="zapgb-pagination-wrapper" style="
            justify-content: <?php 
                echo $zapgb_atts['paginationAlignment'] === 'center' ? 'center' : 
                     ($zapgb_atts['paginationAlignment'] === 'right' ? 'flex-end' : 'flex-start'); 
            ?>;
        ">
            <?php if ( $zapgb_atts['paginationType'] === 'numeric' ) : ?>
                <div class="pagination zapgb-styled-pagination">
                    <?php
                    echo wp_kses_post(
                        paginate_links([
                            'base'      => str_replace( 999999999, '%#%', esc_url( get_pagenum_link( 999999999 ) ) ),
                            'format'    => '?paged=%#%',
                            'current'   => max( 1, $zapgb_paged ),
                            'total'     => $zapgb_total_pages,
                            'prev_text' => '<span class="dashicons dashicons-arrow-left-alt2"></span>',
                            'next_text' => '<span class="dashicons dashicons-arrow-right-alt2"></span>',
                            'type'      => 'plain',
                        ])
                    );

                    ?>
                </div>
            <?php endif; ?>

            <?php if ( $zapgb_atts['paginationType'] === 'load_more' ) : ?>
                <div class="zapgb-load-more-wrap">
                    <button 
                        class="zapgb-load-more-btn" 
                        data-atts='<?php echo esc_attr( wp_json_encode( $zapgb_atts ) ); ?>' 
                        data-paged="2" 
                        data-total-pages="<?php echo esc_attr( $zapgb_total_pages ); ?>"
                    >
                        <?php echo esc_html__('Load More', 'zamzam-post-grid-blocks'); ?>
                    </button>
                    <div class="zapgb-loader" style="display:none;">Loading...</div>
                </div>
            <?php endif; ?>
        </div>
    <?php endif; ?>
</div>
<?php
// phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped
echo ob_get_clean();