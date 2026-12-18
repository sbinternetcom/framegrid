<?php
/**
 * Native Divi 5 module integration for FrameGrid.
 *
 * @package FrameGrid
 */

namespace FrameGrid\Divi5;

if ( ! defined( 'ABSPATH' ) ) {
    exit;
}

use ET\Builder\Framework\DependencyManagement\Interfaces\DependencyInterface;
use ET\Builder\FrontEnd\Module\Style;
use ET\Builder\Packages\Module\Module;
use ET\Builder\Packages\Module\Options\Element\ElementClassnames;
use ET\Builder\Packages\ModuleLibrary\ModuleRegistration;

/**
 * Native Divi 5 FrameGrid Gallery module.
 */
class FrameGridModule implements DependencyInterface {
    /**
     * Load module registration.
     */
    public function load() {
        if ( did_action( 'init' ) ) {
            self::register_module();
        } else {
            add_action( 'init', array( self::class, 'register_module' ), 20 );
        }
    }

    /**
     * Register the Divi module from module.json.
     */
    public static function register_module() {
        ModuleRegistration::register_module(
            dirname( __DIR__ ) . '/visual-builder/build',
            array(
                'render_callback' => array( self::class, 'render_callback' ),
            )
        );
    }

    /**
     * Module metadata, decoded once per request.
     *
     * @return array
     */
    private static function metadata() {
        static $metadata;
        if ( null === $metadata ) {
            $metadata = json_decode( file_get_contents( dirname( __DIR__ ) . '/visual-builder/build/module.json' ), true );
        }
        return $metadata;
    }

    /**
     * Convert Divi's saved attributes into FrameGrid gallery settings.
     *
     * Every field is non-responsive, so only the desktop value is read. The shared
     * renderer validates and clamps everything, so "12px" style range values are fine.
     *
     * @param array $attrs Divi module attributes.
     * @return array
     */
    public static function gallery_settings( $attrs ) {
        $settings = array();
        foreach ( self::metadata()['attributes'] as $key => $definition ) {
            if ( 'module' === $key ) {
                continue;
            }
            $settings[ $key ] = $attrs[ $key ]['innerContent']['desktop']['value']
                ?? $definition['default']['innerContent']['desktop']['value']
                ?? '';
        }
        foreach ( array( 'randomOrder', 'lightboxCaptions', 'openInNewTab', 'showFilters', 'stagger' ) as $key ) {
            $settings[ $key ] = 'on' === $settings[ $key ];
        }
        // Divi's gallery field saves a comma-separated string of attachment IDs.
        $settings['images'] = is_array( $settings['images'] ) ? $settings['images'] : explode( ',', (string) $settings['images'] );
        return $settings;
    }

    /**
     * Render standard Divi module styles.
     *
     * @param array $args Renderer arguments.
     */
    public static function module_styles( $args ) {
        $elements = $args['elements'];
        Style::add(
            array(
                'id'            => $args['id'],
                'name'          => $args['name'],
                'orderIndex'    => $args['orderIndex'],
                'storeInstance' => $args['storeInstance'],
                'styles'        => array(
                    $elements->style(
                        array(
                            'attrName'   => 'module',
                            'styleProps' => array(
                                'disabledOn' => array(
                                    'disabledModuleVisibility' => $args['settings']['disabledModuleVisibility'] ?? null,
                                ),
                            ),
                        )
                    ),
                ),
            )
        );
    }

    /**
     * Register standard Divi script data.
     *
     * @param array $args Renderer arguments.
     */
    public static function module_script_data( $args ) {
        $args['elements']->script_data( array( 'attrName' => 'module' ) );
    }

    /**
     * Add standard Divi decoration classnames.
     *
     * @param array $args Renderer arguments.
     */
    public static function module_classnames( $args ) {
        $args['classnamesInstance']->add(
            ElementClassnames::classnames(
                array(
                    'attrs' => $args['attrs']['module']['decoration'] ?? array(),
                )
            )
        );
    }

    /**
     * Server-side frontend renderer.
     *
     * @param array     $attrs    Module attributes.
     * @param string    $content  Existing module content.
     * @param \WP_Block $block    Parsed Divi block.
     * @param object    $elements Divi elements helper.
     * @return string
     */
    public static function render_callback( $attrs, $content, $block, $elements ) {
        $inner = \framegrid_render_gallery( self::gallery_settings( $attrs ), false );
        if ( '' === $inner ) {
            return '';
        }

        $module_elements = $elements->style_components( array( 'attrName' => 'module' ) );

        return Module::render(
            array(
                'orderIndex'          => $block->parsed_block['orderIndex'],
                'storeInstance'       => $block->parsed_block['storeInstance'],
                'attrs'               => $attrs,
                'elements'            => $elements,
                'id'                  => $block->parsed_block['id'],
                'moduleClassName'     => 'framegrid_divi_module',
                'name'                => $block->block_type->name,
                'classnamesFunction'  => array( self::class, 'module_classnames' ),
                'moduleCategory'      => $block->block_type->category,
                'stylesComponent'     => array( self::class, 'module_styles' ),
                'scriptDataComponent' => array( self::class, 'module_script_data' ),
                'children'            => $module_elements . '<div class="et_pb_module_inner">' . $inner . '</div>',
            )
        );
    }
}
