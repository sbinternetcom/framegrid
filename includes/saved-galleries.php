<?php
/**
 * Saved galleries: edit a gallery once in wp-admin, place it anywhere with [framegrid id="…"].
 *
 * For Divi 4, other page builders, widgets and the classic editor, which can't use the block.
 *
 * @package FrameGrid
 */

if ( ! defined( 'ABSPATH' ) ) {
    exit;
}

define( 'FRAMEGRID_POST_TYPE', 'framegrid_gallery' );

/**
 * REST access for saved galleries is limited to people who can edit them.
 *
 * The block editor needs the REST API, but gallery settings aren't public content.
 */
class FrameGrid_Gallery_REST_Controller extends WP_REST_Posts_Controller {
    /**
     * Require edit rights to list galleries.
     *
     * @param WP_REST_Request $request Request.
     * @return true|WP_Error
     */
    public function get_items_permissions_check( $request ) {
        if ( ! current_user_can( get_post_type_object( $this->post_type )->cap->edit_posts ) ) {
            return new WP_Error( 'rest_forbidden', __( 'Sorry, you are not allowed to view galleries.', 'framegrid' ), array( 'status' => rest_authorization_required_code() ) );
        }
        return parent::get_items_permissions_check( $request );
    }

    /**
     * Require edit rights to read a gallery.
     *
     * @param WP_REST_Request $request Request.
     * @return true|WP_Error
     */
    public function get_item_permissions_check( $request ) {
        if ( ! current_user_can( 'edit_post', (int) $request['id'] ) ) {
            return new WP_Error( 'rest_forbidden', __( 'Sorry, you are not allowed to view this gallery.', 'framegrid' ), array( 'status' => rest_authorization_required_code() ) );
        }
        return parent::get_item_permissions_check( $request );
    }
}

/** Register the private post type that stores saved galleries. */
function framegrid_register_post_type() {
    register_post_type(
        FRAMEGRID_POST_TYPE,
        array(
            'labels'                => array(
                'name'               => __( 'Galleries', 'framegrid' ),
                'singular_name'      => __( 'Gallery', 'framegrid' ),
                'menu_name'          => __( 'Galleries', 'framegrid' ),
                'all_items'          => __( 'All Galleries', 'framegrid' ),
                'add_new'            => __( 'Add New Gallery', 'framegrid' ),
                'add_new_item'       => __( 'Add New Gallery', 'framegrid' ),
                'edit_item'          => __( 'Edit Gallery', 'framegrid' ),
                'new_item'           => __( 'New Gallery', 'framegrid' ),
                'search_items'       => __( 'Search Galleries', 'framegrid' ),
                'not_found'          => __( 'No galleries found.', 'framegrid' ),
                'not_found_in_trash' => __( 'No galleries found in Trash.', 'framegrid' ),
                'item_published'     => __( 'Gallery published.', 'framegrid' ),
                'item_updated'       => __( 'Gallery updated.', 'framegrid' ),
            ),
            'public'                => false,
            'show_ui'               => true,
            'show_in_menu'          => true,
            'show_in_admin_bar'     => false,
            'show_in_nav_menus'     => false,
            'show_in_rest'          => true,
            'rest_controller_class' => 'FrameGrid_Gallery_REST_Controller',
            'menu_position'         => 11,
            'menu_icon'             => 'dashicons-format-gallery',
            'supports'              => array( 'title', 'editor', 'revisions' ),
            'template'              => array( array( 'framegrid/gallery' ) ),
            'template_lock'         => 'all',
        )
    );
}
add_action( 'init', 'framegrid_register_post_type' );

/** Always edit galleries in the block editor, even when Divi or a plugin turns on the classic editor. */
function framegrid_force_block_editor( $use, $post_type_or_post ) {
    $post_type = $post_type_or_post instanceof WP_Post ? $post_type_or_post->post_type : $post_type_or_post;
    return FRAMEGRID_POST_TYPE === $post_type ? true : $use;
}
add_filter( 'use_block_editor_for_post_type', 'framegrid_force_block_editor', PHP_INT_MAX, 2 );
add_filter( 'use_block_editor_for_post', 'framegrid_force_block_editor', PHP_INT_MAX, 2 );

/** Keep the Divi Builder off gallery screens; the gallery block is the whole editor. */
function framegrid_exclude_from_divi( $post_types ) {
    return array_values( array_diff( (array) $post_types, array( FRAMEGRID_POST_TYPE ) ) );
}
add_filter( 'et_builder_post_types', 'framegrid_exclude_from_divi' );

/**
 * The shortcode for a saved gallery.
 *
 * @param int $id Gallery post ID.
 * @return string
 */
function framegrid_gallery_shortcode_text( $id ) {
    return sprintf( '[framegrid id="%d"]', $id );
}

/**
 * Render a saved gallery. Drafts are only shown to people who can edit them.
 *
 * @param int $id Gallery post ID.
 * @return string Escaped HTML.
 */
function framegrid_render_saved_gallery( $id ) {
    $post = get_post( absint( $id ) );
    if ( ! $post || FRAMEGRID_POST_TYPE !== $post->post_type ) {
        return '';
    }
    if ( 'publish' !== $post->post_status && ! current_user_can( 'edit_post', $post->ID ) ) {
        return '';
    }
    foreach ( parse_blocks( $post->post_content ) as $block ) {
        if ( 'framegrid/gallery' === $block['blockName'] ) {
            return framegrid_render_gallery( $block['attrs'], false );
        }
    }
    return '';
}

/**
 * Builders that render shortcodes over AJAX (such as the Divi 4 Visual Builder) never print
 * styles enqueued during that request, so load them up front there and on pages using the shortcode.
 */
function framegrid_enqueue_for_shortcodes() {
    $in_builder = function_exists( 'et_core_is_fb_enabled' ) && et_core_is_fb_enabled();
    $has_code   = is_singular() && has_shortcode( (string) get_post_field( 'post_content', get_queried_object_id() ), 'framegrid' );
    if ( $in_builder || $has_code ) {
        wp_enqueue_style( 'framegrid-style' );
    }
}
add_action( 'wp_enqueue_scripts', 'framegrid_enqueue_for_shortcodes' );

/** Add a Shortcode column to the Galleries list. */
function framegrid_gallery_columns( $columns ) {
    $out = array();
    foreach ( $columns as $key => $label ) {
        $out[ $key ] = $label;
        if ( 'title' === $key ) {
            $out['framegrid_shortcode'] = __( 'Shortcode', 'framegrid' );
        }
    }
    return $out;
}
add_filter( 'manage_' . FRAMEGRID_POST_TYPE . '_posts_columns', 'framegrid_gallery_columns' );

/** Print the Shortcode column. */
function framegrid_gallery_column_content( $column, $post_id ) {
    if ( 'framegrid_shortcode' !== $column ) {
        return;
    }
    framegrid_copy_field( framegrid_gallery_shortcode_text( $post_id ) );
}
add_action( 'manage_' . FRAMEGRID_POST_TYPE . '_posts_custom_column', 'framegrid_gallery_column_content', 10, 2 );

/**
 * A read-only shortcode field with a Copy button (wired up by assets/admin.js).
 *
 * @param string $code Shortcode text.
 */
function framegrid_copy_field( $code ) {
    printf(
        '<span class="framegrid-copy"><input type="text" readonly class="framegrid-copy__input code" value="%1$s" aria-label="%2$s"> <button type="button" class="button button-small framegrid-copy__button">%3$s</button></span>',
        esc_attr( $code ),
        esc_attr__( 'Gallery shortcode', 'framegrid' ),
        esc_html__( 'Copy', 'framegrid' )
    );
}

/** Admin assets for the Galleries screens. */
function framegrid_admin_assets() {
    $screen = get_current_screen();
    if ( ! $screen || FRAMEGRID_POST_TYPE !== $screen->post_type ) {
        return;
    }
    $url = plugin_dir_url( __DIR__ );
    wp_enqueue_style( 'framegrid-admin', $url . 'assets/admin.css', array(), FRAMEGRID_VERSION );
    wp_enqueue_script( 'framegrid-admin', $url . 'assets/admin.js', array( 'wp-i18n' ), FRAMEGRID_VERSION, true );
}
add_action( 'admin_enqueue_scripts', 'framegrid_admin_assets' );

/** Shortcode panel in the block editor's sidebar for galleries. */
function framegrid_editor_panel_assets() {
    $screen = get_current_screen();
    if ( ! $screen || FRAMEGRID_POST_TYPE !== $screen->post_type ) {
        return;
    }
    wp_enqueue_script(
        'framegrid-editor-panel',
        plugin_dir_url( __DIR__ ) . 'assets/editor-panel.js',
        array( 'framegrid-admin', 'wp-plugins', 'wp-editor', 'wp-element', 'wp-components', 'wp-data', 'wp-i18n' ),
        FRAMEGRID_VERSION,
        true
    );
}
add_action( 'enqueue_block_editor_assets', 'framegrid_editor_panel_assets' );
