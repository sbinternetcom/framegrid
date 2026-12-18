<?php
/**
 * Plugin Name:       FrameGrid
 * Description:       Lightweight image galleries: grid, masonry and justified layouts, hover effects, overlays, animations, filters and a built-in lightbox.
 * Version:           0.3.0
 * Requires at least: 6.6
 * Requires PHP:      7.4
 * Author:            SB Internet
 * Author URI:        https://sbinternet.com/
 * Plugin URI:        https://sbinternet.com/framegrid/
 * License:           GPL-2.0-or-later
 * License URI:       https://www.gnu.org/licenses/gpl-2.0.html
 * Text Domain:       framegrid
 */

if ( ! defined( 'ABSPATH' ) ) {
    exit;
}

// The plugin header is the single release-version source.
define( 'FRAMEGRID_VERSION', get_file_data( __FILE__, array( 'Version' => 'Version' ) )['Version'] );
require_once __DIR__ . '/includes/gallery.php';
require_once __DIR__ . '/includes/attachment-fields.php';
require_once __DIR__ . '/includes/saved-galleries.php';

/** Register shared assets without forcing site-wide enqueues. */
function framegrid_register_assets() {
    $url = plugin_dir_url( __FILE__ );
    wp_register_style( 'framegrid-style', $url . 'assets/framegrid.css', array(), FRAMEGRID_VERSION );
    wp_register_script( 'framegrid-frontend', $url . 'assets/framegrid.js', array(), FRAMEGRID_VERSION, true );
    wp_localize_script(
        'framegrid-frontend',
        'framegridL10n',
        array(
            'dialog'   => __( 'Image viewer', 'framegrid' ),
            'close'    => __( 'Close', 'framegrid' ),
            'previous' => __( 'Previous image', 'framegrid' ),
            'next'     => __( 'Next image', 'framegrid' ),
            /* translators: 1: current image number, 2: total images. */
            'counter'  => __( '%1$s of %2$s', 'framegrid' ),
        )
    );
}
add_action( 'init', 'framegrid_register_assets', 0 );

/** Register the Gutenberg block from metadata. */
function framegrid_register_block() {
    register_block_type( __DIR__ . '/block', array( 'version' => FRAMEGRID_VERSION ) );
}
add_action( 'init', 'framegrid_register_block' );

/** Divi owns its autoloader; load our class only when its dependency tree is ready. */
function framegrid_load_divi5_integration( $dependency_tree ) {
    if ( ! interface_exists( '\\ET\\Builder\\Framework\\DependencyManagement\\Interfaces\\DependencyInterface' ) ) {
        return;
    }
    require_once __DIR__ . '/divi/server/index.php';
    $dependency_tree->add_dependency( new \FrameGrid\Divi5\FrameGridModule() );
}
add_action( 'divi_module_library_modules_dependency_tree', 'framegrid_load_divi5_integration' );

/**
 * Enqueue FrameGrid's Divi 5 Visual Builder bundle.
 */
function framegrid_enqueue_divi5_visual_builder_assets() {
    if ( ! function_exists( 'et_core_is_fb_enabled' ) || ! function_exists( 'et_builder_d5_enabled' ) ) {
        return;
    }

    if ( ! et_core_is_fb_enabled() || ! et_builder_d5_enabled() ) {
        return;
    }

    if ( ! class_exists( '\\ET\Builder\VisualBuilder\Assets\PackageBuildManager' ) ) {
        return;
    }

    \ET\Builder\VisualBuilder\Assets\PackageBuildManager::register_package_build(
        array(
            'name'    => 'framegrid-divi5-visual-builder',
            'version' => FRAMEGRID_VERSION,
            'script'  => array(
                'src'                => plugin_dir_url( __FILE__ ) . 'divi/visual-builder/build/framegrid-divi5.js',
                'deps'               => array( 'divi-module', 'divi-module-library', 'wp-hooks' ),
                'enqueue_top_window' => false,
                'enqueue_app_window' => true,
            ),
            // module.json's "style" doesn't reach the builder canvas, so load it here too.
            'style'   => array(
                'src'                => plugin_dir_url( __FILE__ ) . 'assets/framegrid.css',
                'enqueue_top_window' => false,
                'enqueue_app_window' => true,
            ),
        )
    );
}
add_action( 'divi_visual_builder_assets_before_enqueue_scripts', 'framegrid_enqueue_divi5_visual_builder_assets' );

/**
 * [framegrid id="42"] shows a saved gallery from the Galleries screen.
 * [framegrid ids="1,2,3" layout="masonry"] builds one inline.
 * For classic content, widgets, Divi 4 and other page builders.
 */
function framegrid_shortcode( $atts ) {
    $atts = (array) $atts;
    if ( ! empty( $atts['id'] ) ) {
        return framegrid_render_saved_gallery( $atts['id'] );
    }
    return framegrid_render_gallery( framegrid_shortcode_atts( $atts ), false );
}
add_shortcode( 'framegrid', 'framegrid_shortcode' );
