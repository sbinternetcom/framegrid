<?php
/**
 * Per-image FrameGrid fields in the Media Library: custom link and filter tags.
 *
 * Stored on the attachment, so they follow the image into every gallery.
 *
 * @package FrameGrid
 */

if ( ! defined( 'ABSPATH' ) ) {
    exit;
}

/** Add fields to the attachment details panel (media modal and edit screen). */
function framegrid_attachment_fields_to_edit( $fields, $post ) {
    if ( ! wp_attachment_is_image( $post ) ) {
        return $fields;
    }

    $fields['framegrid_link'] = array(
        'label' => __( 'Gallery link', 'framegrid' ),
        'input' => 'text',
        'value' => get_post_meta( $post->ID, '_framegrid_link', true ),
        'helps' => __( 'Used by FrameGrid galleries set to "Custom link".', 'framegrid' ),
    );
    $fields['framegrid_filters'] = array(
        'label' => __( 'Gallery filters', 'framegrid' ),
        'input' => 'text',
        'value' => get_post_meta( $post->ID, '_framegrid_filters', true ),
        'helps' => __( 'Comma-separated, e.g. "Weddings, Portraits".', 'framegrid' ),
    );

    return $fields;
}
add_filter( 'attachment_fields_to_edit', 'framegrid_attachment_fields_to_edit', 10, 2 );

/** Persist the fields. Core has already checked edit_post for this attachment. */
function framegrid_attachment_fields_to_save( $post, $attachment ) {
    $meta = array(
        '_framegrid_link'    => isset( $attachment['framegrid_link'] ) ? esc_url_raw( trim( wp_unslash( $attachment['framegrid_link'] ) ) ) : null,
        '_framegrid_filters' => isset( $attachment['framegrid_filters'] ) ? implode( ', ', framegrid_parse_filter_labels( wp_unslash( $attachment['framegrid_filters'] ) ) ) : null,
    );

    foreach ( $meta as $key => $value ) {
        if ( null === $value ) {
            continue;
        }
        if ( '' === $value ) {
            delete_post_meta( $post['ID'], $key );
        } else {
            update_post_meta( $post['ID'], $key, $value );
        }
    }

    return $post;
}
add_filter( 'attachment_fields_to_save', 'framegrid_attachment_fields_to_save', 10, 2 );

/**
 * Split a comma-separated filter string into unique, clean labels.
 *
 * @param string $raw Raw input.
 * @return string[]
 */
function framegrid_parse_filter_labels( $raw ) {
    $labels = array();
    foreach ( explode( ',', (string) $raw ) as $label ) {
        $label = sanitize_text_field( $label );
        $slug  = sanitize_title( $label );
        if ( '' !== $slug && ! isset( $labels[ $slug ] ) ) {
            $labels[ $slug ] = $label;
        }
    }
    return array_values( $labels );
}
