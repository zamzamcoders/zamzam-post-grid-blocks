<?php
/**
 * @package Zamzam Post Grid Blocks
 * @version 1.0.0
 * Plugin Name:       Zamzam Post Grid Blocks
 * Plugin URI:        http://github.com/faridmia/zamzam-post-grid-blocks
 * Description:       Display your WordPress posts beautifully with Zamzam Post Grid Blocks – a powerful Gutenberg block plugin. Build responsive post grids layout. Perfect for blog, magazine, news, and portfolio websites. No coding required – complete visual customization included!.
 * Version:           1.0.0
 * Requires at least: 4.7
 * Requires PHP:      7.4
 * Author:            zamzamcoders
 * Author URI:        https://profiles.wordpress.org/zamzamcoders/
 * License:           GPL-2.0-or-later
 * License URI:       https://www.gnu.org/licenses/gpl-2.0.html
 * Text Domain:       zamzam-post-grid-blocks
 * Domain Path:       /i18n/languages
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit; // Exit if accessed directly.
}

/**
* Define Plugins Contants
*/
define('ZAPGB_VERSION', '1.0.0');
define('ZAPGB_CORE_URL', plugin_dir_url(__FILE__));
define('ZAPGB_PLUGIN_ROOT', __FILE__);
define('ZAPGB_PLUGIN_PATH', plugin_dir_path(ZAPGB_PLUGIN_ROOT));
define('ZAPGB_PLUGIN_TITLE', 'Zamzam Post Grid Blocks');
define('ZAPGB_CORE_ASSETS', ZAPGB_CORE_URL);


/**
 * Registers the block using the metadata loaded from the `block.json` file.
 * Behind the scenes, it registers also all assets so they can be enqueued
 * through the block editor in the corresponding context.
 *
 * @see https://developer.wordpress.org/reference/functions/register_block_type/
 */
function zapgb_register_blocks() {
    $blocks = [
        'zamzam-post-grid-blocks',
    ];

    foreach ( $blocks as $block ) {
        register_block_type( __DIR__ . "/build/{$block}" );
    }
}
add_action( 'init', 'zapgb_register_blocks' );

function zapgb_enqueue_assets() {
    $styles = [
        'zamzam-post-grid-blocks'     => ['src' => 'assets/css/blog.css', 'version' => ZAPGB_VERSION ],
    ];

    // Enqueue Styles
    foreach ($styles as $handle => $style) {
        wp_enqueue_style($handle, ZAPGB_CORE_ASSETS . $style['src'], [], $style['version']);
    }

    $data = [
        'ajaxUrl' => admin_url( 'admin-ajax.php' ),
        'nonce'   => wp_create_nonce( 'zapgb_load_more_nonce' ),
    ];

    wp_register_script(
        'zapgb-shared-data',
        false,
        [],
        ZAPGB_VERSION,  
        true  
    );

    wp_enqueue_script( 'zapgb-shared-data' );

    wp_add_inline_script(
        'zapgb-shared-data',
        'window.zapgbAjax = ' . wp_json_encode( $data ) . ';',
        'before'
    );
}

add_action('enqueue_block_assets', 'zapgb_enqueue_assets');


add_filter( 'block_categories_all', 'zapgb_block_category', 10, 2 );

function zapgb_block_category( $categories, $post ) {

    foreach ( $categories as $category ) {
        if ( $category['slug'] === 'zamzam-post-grid-blocks' ) {
            return $categories;
        }
    }

    array_unshift( $categories, array(
        'slug'  => 'zamzam-post-grid-blocks',
        'title' => __( 'Zamzam Post Grid Blocks', 'zamzam-post-grid-blocks' ),
    ) );

    return $categories;
}


/*ajax load more */
add_action('wp_ajax_zapgb_load_more', 'zapgb_load_more_handler');
add_action('wp_ajax_nopriv_zapgb_load_more', 'zapgb_load_more_handler');

function zapgb_load_more_handler() {

    $nonce = isset($_POST['nonce']) ? sanitize_text_field(wp_unslash($_POST['nonce'])) : '';
    if (empty($nonce) || !wp_verify_nonce($nonce, 'zapgb_load_more_nonce')) {
        wp_send_json_error('Invalid nonce');
        wp_die();
    }

    $atts = [];
    if (isset($_POST['atts'])) {
        // phpcs:ignore WordPress.Security.ValidatedSanitizedInput.InputNotSanitized
        $raw_atts = json_decode(wp_unslash($_POST['atts']), true);
        if (is_array($raw_atts)) {
            $atts = map_deep($raw_atts, 'sanitize_text_field');
        }
    }

    if (empty($atts)) wp_die();

    $post_type   = sanitize_key($atts['source'] ?? 'post');
    $post_status = 'publish';
    $posts_per_page = intval($atts['postsPerPage'] ?? 6);
    $paged          = max(1, intval($_POST['paged'] ?? 1));
    $manual_offset  = intval($atts['offset'] ?? 0);

    $args = [
        'post_type'           => $post_type,
        'post_status'         => $post_status,
        'posts_per_page'      => -1,
        'fields'              => 'ids', 
        'order'               => strtoupper($atts['order'] ?? 'DESC'),
        'orderby'             => sanitize_key($atts['orderBy'] ?? 'date'),
        'ignore_sticky_posts' => !empty($atts['disableSticky']),
    ];

    if (!empty($atts['authors']))           $args['author__in'] = array_map('intval', (array)$atts['authors']);
    if (!empty($atts['includeCategories'])) $args['category__in'] = array_map('intval', (array)$atts['includeCategories']);
    if (!empty($atts['includeTags']))       $args['tag__in'] = array_map('intval', (array)$atts['includeTags']);
    if (!empty($atts['includePosts']))      $args['post__in'] = array_map('intval', (array)$atts['includePosts']);

    $all_post_ids = get_posts($args);

    if (empty($all_post_ids)) wp_die();

    $exclude_ids = !empty($atts['excludePosts']) ? array_map('intval', (array)$atts['excludePosts']) : [];
    if (!empty($atts['excludeCurrent']) && isset($_POST['current_post_id'])) {
        $exclude_ids[] = intval($_POST['current_post_id']);
    }

    if (!empty($exclude_ids)) {
        $all_post_ids = array_diff($all_post_ids, $exclude_ids);
    }

    $current_offset = $manual_offset + (($paged - 1) * $posts_per_page);
    $paged_ids = array_slice($all_post_ids, $current_offset, $posts_per_page);

    if (empty($paged_ids)) wp_die();

    $query = new WP_Query([
        'post_type'      => $post_type,
        'post_status'    => $post_status,
        'post__in'       => $paged_ids,
        'orderby'        => 'post__in',
        'posts_per_page' => count($paged_ids),
        'no_found_rows'  => true,
    ]);

    if ($query->have_posts()) :
        while ($query->have_posts()) : $query->the_post(); ?>
            <article class="zapgb-blog-post-single">
                <div class="inner-box">
                    <?php if (($atts['showThumbnail'] ?? true) && has_post_thumbnail()) : ?>
                        <div class="post-img">
                            <a href="<?php the_permalink(); ?>"><?php the_post_thumbnail('medium'); ?></a>
                        </div>
                    <?php endif; ?>

                    <div class="lower-content">
                        <?php 
                        $categories = get_the_category();
                        if (!empty($categories)) : ?>
                            <div class="zapgb-categories-wrap">
                                <?php foreach ($categories as $cat) : ?>
                                    <span class="single-category">
                                        <a href="<?php echo esc_url(get_category_link($cat->term_id)); ?>">
                                            <?php echo esc_html($cat->name); ?>
                                        </a>
                                    </span>
                                <?php endforeach; ?>
                            </div>
                        <?php endif; ?>


                        <?php if ($atts['showTitle'] ?? true) : ?>
                            <h3 class="title-post">
                                <a href="<?php the_permalink(); ?>">
                                    <?php echo esc_html(wp_trim_words(get_the_title(), $atts['titleWords'] ?? 10)); ?>
                                </a>
                            </h3>
                        <?php endif; ?>

                        <?php if ($atts['showExcerpt'] ?? true) : ?>
                            <div class="content-text">
                                <?php echo esc_html(wp_trim_words(get_the_excerpt(), $atts['excerptWords'] ?? 20)); ?>
                            </div>
                        <?php endif; ?>

                        <?php if (($atts['showMeta'] ?? true)) : ?>
                            <ul class="zapgb-meta">
                                <li><?php echo esc_html(get_the_date()); ?></li>
                                <li><?php the_author(); ?></li>
                            </ul>
                        <?php endif; ?>

                        <?php if ($atts['showReadMore'] ?? true) : ?>
                            <div class="read-more-link">
                                <a href="<?php the_permalink(); ?>" class="readmore-link"><?php echo esc_html($atts['readMoreText'] ?? 'Read More'); ?></a>
                            </div>
                        <?php endif; ?>
                    </div>
                </div>
            </article>
        <?php endwhile;
        wp_reset_postdata();
    endif;

    wp_die();
}