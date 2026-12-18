( function ( blocks, blockEditor, components, element, data, i18n, ServerSideRender ) {
    var el = element.createElement;
    var Fragment = element.Fragment;
    var InspectorControls = blockEditor.InspectorControls;
    var BlockControls = blockEditor.BlockControls;
    var MediaPlaceholder = blockEditor.MediaPlaceholder;
    var MediaUpload = blockEditor.MediaUpload;
    var MediaUploadCheck = blockEditor.MediaUploadCheck;
    var useBlockProps = blockEditor.useBlockProps;
    var PanelBody = components.PanelBody;
    var SelectControl = components.SelectControl;
    var RangeControl = components.RangeControl;
    var TextControl = components.TextControl;
    var ToggleControl = components.ToggleControl;
    var ColorPalette = components.ColorPalette;
    var BaseControl = components.BaseControl;
    var ToolbarGroup = components.ToolbarGroup;
    var ToolbarButton = components.ToolbarButton;
    var Disabled = components.Disabled;
    var __ = i18n.__;

    function toIds( media ) {
        return ( media || [] ).map( function ( item ) {
            return item.id;
        } ).filter( Boolean );
    }

    blocks.registerBlockType( 'framegrid/gallery', {
        edit: function ( props ) {
            var a = props.attributes;
            var set = props.setAttributes;
            var blockProps = useBlockProps();

            var imageSizes = data.useSelect( function ( select ) {
                return select( 'core/block-editor' ).getSettings().imageSizes || [];
            }, [] );
            var palette = blockEditor.useSettings( 'color.palette' )[ 0 ] || [];
            var sizeOptions = imageSizes.map( function ( size ) {
                return { label: size.name, value: size.slug };
            } );

            function onSelect( media ) {
                set( { images: toIds( media ) } );
            }

            if ( ! a.images.length ) {
                return el( 'div', blockProps,
                    el( MediaPlaceholder, {
                        icon: 'format-gallery',
                        labels: {
                            title: __( 'FrameGrid Gallery', 'framegrid' ),
                            instructions: __( 'Upload images or pick them from your Media Library.', 'framegrid' )
                        },
                        accept: 'image/*',
                        allowedTypes: [ 'image' ],
                        multiple: true,
                        onSelect: onSelect
                    } )
                );
            }

            var toggle = function ( key ) {
                return function ( value ) {
                    var next = {};
                    next[ key ] = value;
                    set( next );
                };
            };

            return el( Fragment, null,
                el( BlockControls, null,
                    el( MediaUploadCheck, null,
                        el( ToolbarGroup, null,
                            el( MediaUpload, {
                                allowedTypes: [ 'image' ],
                                multiple: true,
                                gallery: true,
                                value: a.images,
                                onSelect: onSelect,
                                render: function ( obj ) {
                                    return el( ToolbarButton, { onClick: obj.open }, __( 'Edit images', 'framegrid' ) );
                                }
                            } )
                        )
                    )
                ),
                el( InspectorControls, null,
                    el( PanelBody, { title: __( 'Layout', 'framegrid' ), initialOpen: true },
                        el( SelectControl, {
                            label: __( 'Layout', 'framegrid' ), value: a.layout,
                            options: [
                                { label: __( 'Grid', 'framegrid' ), value: 'grid' },
                                { label: __( 'Masonry', 'framegrid' ), value: 'masonry' },
                                { label: __( 'Justified rows', 'framegrid' ), value: 'justified' }
                            ],
                            onChange: toggle( 'layout' )
                        } ),
                        a.layout !== 'justified' && el( Fragment, null,
                            el( RangeControl, { label: __( 'Columns (desktop)', 'framegrid' ), min: 1, max: 8, value: a.columns, onChange: toggle( 'columns' ) } ),
                            el( RangeControl, { label: __( 'Columns (tablet)', 'framegrid' ), min: 1, max: 6, value: a.columnsTablet, onChange: toggle( 'columnsTablet' ) } ),
                            el( RangeControl, { label: __( 'Columns (mobile)', 'framegrid' ), min: 1, max: 4, value: a.columnsMobile, onChange: toggle( 'columnsMobile' ) } )
                        ),
                        a.layout === 'grid' && el( SelectControl, {
                            label: __( 'Image shape', 'framegrid' ), value: a.aspectRatio,
                            options: [
                                { label: __( 'Square', 'framegrid' ), value: '1/1' },
                                { label: __( 'Landscape 4:3', 'framegrid' ), value: '4/3' },
                                { label: __( 'Landscape 3:2', 'framegrid' ), value: '3/2' },
                                { label: __( 'Wide 16:9', 'framegrid' ), value: '16/9' },
                                { label: __( 'Portrait 3:4', 'framegrid' ), value: '3/4' },
                                { label: __( 'Portrait 2:3', 'framegrid' ), value: '2/3' },
                                { label: __( 'Original (no crop)', 'framegrid' ), value: 'original' }
                            ],
                            onChange: toggle( 'aspectRatio' )
                        } ),
                        a.layout === 'justified' && el( RangeControl, {
                            label: __( 'Target row height (px)', 'framegrid' ), min: 80, max: 600, step: 10,
                            value: a.rowHeight, onChange: toggle( 'rowHeight' ),
                            help: __( 'Rows shrink to 60% on phones.', 'framegrid' )
                        } ),
                        el( RangeControl, { label: __( 'Spacing (px)', 'framegrid' ), min: 0, max: 80, value: a.gap, onChange: toggle( 'gap' ) } ),
                        el( RangeControl, { label: __( 'Corner radius (px)', 'framegrid' ), min: 0, max: 60, value: a.radius, onChange: toggle( 'radius' ) } ),
                        sizeOptions.length > 0 && el( SelectControl, {
                            label: __( 'Thumbnail size', 'framegrid' ), value: a.imageSize, options: sizeOptions,
                            onChange: toggle( 'imageSize' ),
                            help: __( 'Browsers still pick a smaller file on small screens.', 'framegrid' )
                        } ),
                        el( ToggleControl, { label: __( 'Shuffle order on each page load', 'framegrid' ), checked: a.randomOrder, onChange: toggle( 'randomOrder' ) } )
                    ),
                    el( PanelBody, { title: __( 'Effects', 'framegrid' ), initialOpen: false },
                        el( SelectControl, {
                            label: __( 'Hover effect', 'framegrid' ), value: a.hoverEffect,
                            options: [
                                { label: __( 'Zoom', 'framegrid' ), value: 'zoom' },
                                { label: __( 'Lift', 'framegrid' ), value: 'lift' },
                                { label: __( 'Grayscale to color', 'framegrid' ), value: 'grayscale' },
                                { label: __( 'Dim', 'framegrid' ), value: 'dim' },
                                { label: __( 'None', 'framegrid' ), value: 'none' }
                            ],
                            onChange: toggle( 'hoverEffect' )
                        } ),
                        el( SelectControl, {
                            label: __( 'Shadow', 'framegrid' ), value: a.shadow,
                            options: [
                                { label: __( 'None', 'framegrid' ), value: 'none' },
                                { label: __( 'Soft', 'framegrid' ), value: 'soft' },
                                { label: __( 'Strong', 'framegrid' ), value: 'strong' }
                            ],
                            onChange: toggle( 'shadow' )
                        } ),
                        el( SelectControl, {
                            label: __( 'Entrance animation', 'framegrid' ), value: a.animation,
                            options: [
                                { label: __( 'None', 'framegrid' ), value: 'none' },
                                { label: __( 'Fade in', 'framegrid' ), value: 'fade' },
                                { label: __( 'Fade and rise', 'framegrid' ), value: 'rise' },
                                { label: __( 'Zoom in', 'framegrid' ), value: 'zoom' },
                                { label: __( 'Blur in', 'framegrid' ), value: 'blur' }
                            ],
                            onChange: toggle( 'animation' ),
                            help: __( 'Plays as images scroll into view. Skipped for visitors who prefer reduced motion.', 'framegrid' )
                        } ),
                        a.animation !== 'none' && el( ToggleControl, {
                            label: __( 'Stagger', 'framegrid' ), checked: a.stagger, onChange: toggle( 'stagger' ),
                            help: __( 'Images that come into view together appear one after another.', 'framegrid' )
                        } )
                    ),
                    el( PanelBody, { title: __( 'Captions', 'framegrid' ), initialOpen: false },
                        el( SelectControl, {
                            label: __( 'Caption style', 'framegrid' ), value: a.captionStyle,
                            options: [
                                { label: __( 'Hidden', 'framegrid' ), value: 'none' },
                                { label: __( 'Below image', 'framegrid' ), value: 'below' },
                                { label: __( 'Overlay', 'framegrid' ), value: 'overlay' },
                                { label: __( 'Overlay on hover', 'framegrid' ), value: 'hover' }
                            ],
                            onChange: toggle( 'captionStyle' )
                        } ),
                        el( SelectControl, {
                            label: __( 'Caption text', 'framegrid' ), value: a.captionSource,
                            options: [
                                { label: __( 'Image caption', 'framegrid' ), value: 'caption' },
                                { label: __( 'Image title', 'framegrid' ), value: 'title' },
                                { label: __( 'Title and caption', 'framegrid' ), value: 'both' }
                            ],
                            onChange: toggle( 'captionSource' )
                        } ),
                        ( a.captionStyle === 'overlay' || a.captionStyle === 'hover' ) && el( Fragment, null,
                            el( SelectControl, {
                                label: __( 'Overlay style', 'framegrid' ), value: a.overlayStyle,
                                options: [
                                    { label: __( 'Gradient', 'framegrid' ), value: 'gradient' },
                                    { label: __( 'Tint', 'framegrid' ), value: 'tint' },
                                    { label: __( 'Centered, with icon', 'framegrid' ), value: 'center' },
                                    { label: __( 'Panel', 'framegrid' ), value: 'panel' }
                                ],
                                onChange: toggle( 'overlayStyle' ),
                                help: {
                                    gradient: __( 'A dark fade behind the text at the bottom.', 'framegrid' ),
                                    tint: __( 'Washes the whole image in the overlay color.', 'framegrid' ),
                                    center: __( 'Washes the image and centers the text, with a zoom or link icon.', 'framegrid' ),
                                    panel: __( 'A solid bar along the bottom. On hover it slides up.', 'framegrid' )
                                }[ a.overlayStyle ]
                            } ),
                            el( BaseControl, { id: 'framegrid-overlay-color', label: __( 'Overlay color', 'framegrid' ), help: __( 'Leave empty for the default.', 'framegrid' ), __nextHasNoMarginBottom: true },
                                el( ColorPalette, {
                                    colors: palette,
                                    value: a.overlayColor || undefined,
                                    enableAlpha: false,
                                    clearable: true,
                                    onChange: function ( value ) {
                                        set( { overlayColor: value || '' } );
                                    }
                                } )
                            ),
                            el( RangeControl, { label: __( 'Overlay opacity (%)', 'framegrid' ), min: 0, max: 100, value: a.overlayOpacity, onChange: toggle( 'overlayOpacity' ) } )
                        )
                    ),
                    el( PanelBody, { title: __( 'Links and lightbox', 'framegrid' ), initialOpen: false },
                        el( SelectControl, {
                            label: __( 'Clicking an image', 'framegrid' ), value: a.linkTo,
                            options: [
                                { label: __( 'Opens the lightbox', 'framegrid' ), value: 'lightbox' },
                                { label: __( 'Opens the image file', 'framegrid' ), value: 'file' },
                                { label: __( 'Opens the attachment page', 'framegrid' ), value: 'attachment' },
                                { label: __( 'Follows its custom link', 'framegrid' ), value: 'custom' },
                                { label: __( 'Does nothing', 'framegrid' ), value: 'none' }
                            ],
                            onChange: toggle( 'linkTo' ),
                            help: a.linkTo === 'custom'
                                ? __( 'Set each image\'s "Gallery link" in the Media Library. Images without one are not linked.', 'framegrid' )
                                : undefined
                        } ),
                        a.linkTo === 'lightbox' && el( ToggleControl, {
                            label: __( 'Show captions in lightbox', 'framegrid' ), checked: a.lightboxCaptions, onChange: toggle( 'lightboxCaptions' )
                        } ),
                        [ 'file', 'attachment', 'custom' ].indexOf( a.linkTo ) !== -1 && el( ToggleControl, {
                            label: __( 'Open links in a new tab', 'framegrid' ), checked: a.openInNewTab, onChange: toggle( 'openInNewTab' )
                        } )
                    ),
                    el( PanelBody, { title: __( 'Filters', 'framegrid' ), initialOpen: false },
                        el( ToggleControl, {
                            label: __( 'Show filter buttons', 'framegrid' ), checked: a.showFilters, onChange: toggle( 'showFilters' ),
                            help: __( 'Tag images with comma-separated "Gallery filters" in the Media Library. Buttons appear once at least one image is tagged.', 'framegrid' )
                        } ),
                        a.showFilters && el( TextControl, {
                            label: __( '"All" button label', 'framegrid' ), value: a.filterAllLabel,
                            placeholder: __( 'All', 'framegrid' ), onChange: toggle( 'filterAllLabel' )
                        } )
                    )
                ),
                el( 'div', blockProps,
                    el( Disabled, null,
                        el( ServerSideRender, {
                            block: 'framegrid/gallery',
                            attributes: a,
                            skipBlockSupportAttributes: true
                        } )
                    )
                )
            );
        },
        save: function () {
            return null;
        }
    } );
}(
    window.wp.blocks,
    window.wp.blockEditor,
    window.wp.components,
    window.wp.element,
    window.wp.data,
    window.wp.i18n,
    window.wp.serverSideRender
) );
