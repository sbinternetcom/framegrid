<?php
/**
 * Shared gallery renderer used by the block and the shortcode.
 *
 * @package FrameGrid
 */

if ( ! defined( 'ABSPATH' ) ) {
    exit;
}

/** Default settings, keyed by block attribute name. */
function framegrid_defaults() {
    return array(
        'images'           => array(),
        'layout'           => 'grid',
        'columns'          => 3,
        'columnsTablet'    => 2,
        'columnsMobile'    => 1,
        'aspectRatio'      => '1/1',
        'rowHeight'        => 240,
        'gap'              => 12,
        'radius'           => 4,
        'imageSize'        => 'large',
        'hoverEffect'      => 'zoom',
        'captionStyle'     => 'none',
        'captionSource'    => 'caption',
        'linkTo'           => 'lightbox',
        'lightboxCaptions' => true,
        'showFilters'      => false,
        'filterAllLabel'   => '',
        'shadow'           => 'none',
        'animation'        => 'none',
        'randomOrder'      => false,
        'openInNewTab'     => false,
    );
}

/** Allowed values for enumerated settings; the first entry is the fallback. */
function framegrid_choices() {
    return array(
        'layout'        => array( 'grid', 'masonry', 'justified' ),
        'aspectRatio'   => array( '1/1', '4/3', '3/2', '16/9', '3/4', '2/3', 'original' ),
        'hoverEffect'   => array( 'zoom', 'none', 'lift', 'grayscale', 'dim' ),
        'captionStyle'  => array( 'none', 'below', 'overlay', 'hover' ),
        'captionSource' => array( 'caption', 'title' ),
        'linkTo'        => array( 'lightbox', 'file', 'attachment', 'custom', 'none' ),
        'shadow'        => array( 'none', 'soft', 'strong' ),
        'animation'     => array( 'none', 'fade', 'rise' ),
    );
}

/**
 * Map lowercase shortcode attributes onto block attribute names.
 *
 * @param array $atts Raw shortcode attributes.
 * @return array
 */
function framegrid_shortcode_atts( $atts ) {
    $map = array(
        'ids'               => 'images',
        'layout'            => 'layout',
        'columns'           => 'columns',
        'columns_tablet'    => 'columnsTablet',
        'columns_mobile'    => 'columnsMobile',
        'aspect_ratio'      => 'aspectRatio',
        'row_height'        => 'rowHeight',
        'gap'               => 'gap',
        'radius'            => 'radius',
        'image_size'        => 'imageSize',
        'hover'             => 'hoverEffect',
        'captions'          => 'captionStyle',
        'caption_source'    => 'captionSource',
        'link'              => 'linkTo',
        'lightbox_captions' => 'lightboxCaptions',
        'filters'           => 'showFilters',
        'filter_all_label'  => 'filterAllLabel',
        'shadow'            => 'shadow',
        'animation'         => 'animation',
        'random'            => 'randomOrder',
        'new_tab'           => 'openInNewTab',
    );
    $out = array();
    foreach ( $map as $from => $to ) {
        if ( isset( $atts[ $from ] ) ) {
            $out[ $to ] = $atts[ $from ];
        }
    }
    if ( isset( $out['images'] ) ) {
        $out['images'] = explode( ',', (string) $out['images'] );
    }
    return $out;
}

/**
 * Validate and clamp settings from any source.
 *
 * @param array $atts Raw settings.
 * @return array
 */
function framegrid_normalize( $atts ) {
    $defaults = framegrid_defaults();
    $atts     = array_merge( $defaults, array_intersect_key( (array) $atts, $defaults ) );

    foreach ( framegrid_choices() as $key => $allowed ) {
        $atts[ $key ] = in_array( (string) $atts[ $key ], $allowed, true ) ? (string) $atts[ $key ] : $allowed[0];
    }

    $ints = array(
        'columns'       => array( 1, 8 ),
        'columnsTablet' => array( 1, 6 ),
        'columnsMobile' => array( 1, 4 ),
        'rowHeight'     => array( 80, 600 ),
        'gap'           => array( 0, 80 ),
        'radius'        => array( 0, 60 ),
    );
    foreach ( $ints as $key => $range ) {
        $atts[ $key ] = max( $range[0], min( $range[1], (int) $atts[ $key ] ) );
    }

    foreach ( array( 'lightboxCaptions', 'showFilters', 'randomOrder', 'openInNewTab' ) as $key ) {
        $atts[ $key ] = filter_var( $atts[ $key ], FILTER_VALIDATE_BOOLEAN );
    }

    $sizes = array_merge( get_intermediate_image_sizes(), array( 'full' ) );
    if ( ! in_array( $atts['imageSize'], $sizes, true ) ) {
        $atts['imageSize'] = $defaults['imageSize'];
    }

    $atts['images']         = array_values( array_unique( array_filter( array_map( 'absint', (array) $atts['images'] ) ) ) );
    $atts['filterAllLabel'] = sanitize_text_field( (string) $atts['filterAllLabel'] );

    return $atts;
}

/**
 * Collect everything the template needs for each image.
 *
 * @param array $atts Normalized settings.
 * @return array[]
 */
function framegrid_prepare_items( $atts ) {
    $ids = $atts['images'];
    if ( ! $ids ) {
        return array();
    }
    _prime_post_caches( $ids, false, true );
    if ( $atts['randomOrder'] ) {
        shuffle( $ids );
    }

    $items = array();
    foreach ( $ids as $id ) {
        $post = get_post( $id );
        if ( ! $post || 'attachment' !== $post->post_type || ! wp_attachment_is_image( $id ) ) {
            continue;
        }
        $thumb = wp_get_attachment_image_src( $id, $atts['imageSize'] );
        $full  = wp_get_attachment_image_src( $id, 'full' );
        if ( ! $thumb || ! $full ) {
            continue;
        }

        $caption = 'title' === $atts['captionSource'] ? get_the_title( $id ) : wp_get_attachment_caption( $id );

        switch ( $atts['linkTo'] ) {
            case 'lightbox':
            case 'file':
                $href = $full[0];
                break;
            case 'attachment':
                $href = get_attachment_link( $id );
                break;
            case 'custom':
                $href = get_post_meta( $id, '_framegrid_link', true );
                break;
            default:
                $href = '';
        }

        $items[] = array(
            'id'      => $id,
            'ratio'   => $thumb[2] > 0 ? $thumb[1] / $thumb[2] : 1,
            'caption' => (string) $caption,
            'href'    => (string) $href,
            'full'    => $full,
            'filters' => framegrid_parse_filter_labels( get_post_meta( $id, '_framegrid_filters', true ) ),
        );
    }
    return $items;
}

/**
 * Best-guess `sizes` so browsers fetch an appropriately sized candidate.
 *
 * @param array $atts  Normalized settings.
 * @param float $ratio Image aspect ratio (width / height).
 * @return string
 */
function framegrid_sizes_attr( $atts, $ratio ) {
    if ( 'justified' === $atts['layout'] ) {
        return (int) ceil( $atts['rowHeight'] * $ratio * 1.25 ) . 'px';
    }
    return sprintf(
        '(max-width: 600px) %svw, (max-width: 1024px) %svw, %svw',
        round( 100 / $atts['columnsMobile'], 2 ),
        round( 100 / $atts['columnsTablet'], 2 ),
        round( 100 / $atts['columns'], 2 )
    );
}

/**
 * Render a gallery.
 *
 * @param array $raw_atts Block attributes or mapped shortcode attributes.
 * @param bool  $is_block Whether to merge block-support wrapper attributes.
 * @return string Escaped HTML.
 */
function framegrid_render_gallery( $raw_atts, $is_block ) {
    $atts  = framegrid_normalize( $raw_atts );
    $items = framegrid_prepare_items( $atts );
    if ( ! $items ) {
        return '';
    }

    wp_enqueue_style( 'framegrid-style' );
    $has_lightbox = 'lightbox' === $atts['linkTo'];
    $has_filters  = $atts['showFilters'];
    if ( $has_lightbox || $has_filters || 'none' !== $atts['animation'] || 'justified' === $atts['layout'] ) {
        wp_enqueue_script( 'framegrid-frontend' );
    }

    $filter_labels = array();
    if ( $has_filters ) {
        foreach ( $items as $item ) {
            foreach ( $item['filters'] as $label ) {
                $filter_labels[ sanitize_title( $label ) ] = $label;
            }
        }
        $has_filters = (bool) $filter_labels;
    }

    $classes = array(
        'framegrid',
        'framegrid--' . $atts['layout'],
        'framegrid--hover-' . $atts['hoverEffect'],
        'framegrid--captions-' . $atts['captionStyle'],
        'framegrid--shadow-' . $atts['shadow'],
        'framegrid--anim-' . $atts['animation'],
    );
    $style = sprintf(
        '--fg-cols:%d;--fg-cols-t:%d;--fg-cols-m:%d;--fg-gap:%dpx;--fg-radius:%dpx;--fg-row-h:%dpx;',
        $atts['columns'],
        $atts['columnsTablet'],
        $atts['columnsMobile'],
        $atts['gap'],
        $atts['radius'],
        $atts['rowHeight']
    );
    if ( 'grid' === $atts['layout'] && 'original' !== $atts['aspectRatio'] ) {
        $style .= '--fg-ratio:' . $atts['aspectRatio'] . ';';
        $classes[] = 'framegrid--cropped';
    }

    $wrapper = array(
        'class'          => implode( ' ', $classes ),
        'style'          => $style,
        'data-framegrid' => '',
    );
    if ( $is_block && function_exists( 'get_block_wrapper_attributes' ) ) {
        $wrapper_html = get_block_wrapper_attributes( $wrapper );
    } else {
        $wrapper_html = '';
        foreach ( $wrapper as $name => $value ) {
            $wrapper_html .= sprintf( ' %s="%s"', $name, esc_attr( $value ) );
        }
    }

    $link_target = ( $atts['openInNewTab'] && in_array( $atts['linkTo'], array( 'file', 'attachment', 'custom' ), true ) )
        ? ' target="_blank" rel="noopener"'
        : '';

    ob_start();
    ?>
    <div <?php echo $wrapper_html; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- escaped above or by core. ?>>
        <?php if ( $has_filters ) : ?>
            <div class="framegrid__filters" role="group" aria-label="<?php esc_attr_e( 'Filter images', 'framegrid' ); ?>" hidden>
                <button type="button" class="framegrid__filter" data-filter="*" aria-pressed="true"><?php echo esc_html( $atts['filterAllLabel'] ? $atts['filterAllLabel'] : __( 'All', 'framegrid' ) ); ?></button>
                <?php foreach ( $filter_labels as $slug => $label ) : ?>
                    <button type="button" class="framegrid__filter" data-filter="<?php echo esc_attr( $slug ); ?>" aria-pressed="false"><?php echo esc_html( $label ); ?></button>
                <?php endforeach; ?>
            </div>
        <?php endif; ?>
        <div class="framegrid__items">
            <?php
            foreach ( $items as $item ) :
                $img = wp_get_attachment_image(
                    $item['id'],
                    $atts['imageSize'],
                    false,
                    array(
                        'class' => 'framegrid__img',
                        'sizes' => framegrid_sizes_attr( $atts, $item['ratio'] ),
                    )
                );
                $filter_slugs = implode( ' ', array_map( 'sanitize_title', $item['filters'] ) );
                $caption_text = trim( wp_strip_all_tags( $item['caption'] ) );
                $lightbox_attrs = '';
                if ( $has_lightbox ) {
                    $lightbox_attrs = sprintf(
                        ' data-fg-lightbox data-fg-width="%d" data-fg-height="%d" data-fg-srcset="%s"',
                        $item['full'][1],
                        $item['full'][2],
                        esc_attr( (string) wp_get_attachment_image_srcset( $item['id'], 'full' ) )
                    );
                    if ( $atts['lightboxCaptions'] && '' !== $caption_text ) {
                        $lightbox_attrs .= ' data-fg-caption="' . esc_attr( $caption_text ) . '"';
                    }
                }
                ?>
                <figure class="framegrid__item" style="--fg-r:<?php echo esc_attr( round( $item['ratio'], 4 ) ); ?>" data-filters="<?php echo esc_attr( $filter_slugs ); ?>">
                    <?php if ( $item['href'] ) : ?>
                        <a class="framegrid__link" href="<?php echo esc_url( $item['href'] ); ?>"<?php echo $link_target . $lightbox_attrs; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- escaped above. ?>><?php echo $img; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- core-escaped. ?></a>
                    <?php else : ?>
                        <div class="framegrid__link"><?php echo $img; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- core-escaped. ?></div>
                    <?php endif; ?>
                    <?php if ( 'none' !== $atts['captionStyle'] && '' !== $caption_text ) : ?>
                        <figcaption class="framegrid__caption"><?php echo wp_kses_post( $item['caption'] ); ?></figcaption>
                    <?php endif; ?>
                </figure>
            <?php endforeach; ?>
        </div>
    </div>
    <?php
    return trim( ob_get_clean() );
}
