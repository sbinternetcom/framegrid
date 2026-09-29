( function ( wp ) {
    var el = wp.element.createElement;
    var useState = wp.element.useState;
    var __ = wp.i18n.__;
    var Panel = ( wp.editor && wp.editor.PluginDocumentSettingPanel ) || ( wp.editPost && wp.editPost.PluginDocumentSettingPanel );
    if ( ! Panel ) {
        return;
    }

    function ShortcodePanel() {
        var post = wp.data.useSelect( function ( select ) {
            var editor = select( 'core/editor' );
            return { id: editor.getCurrentPostId(), status: editor.getEditedPostAttribute( 'status' ) };
        }, [] );
        var copiedState = useState( false );

        // The shortcode is the point of this screen, so start with its panel open.
        wp.element.useEffect( function () {
            var name = 'framegrid-shortcode/framegrid-shortcode';
            var editor = wp.data.select( 'core/editor' );
            if ( editor.isEditorPanelOpened && ! editor.isEditorPanelOpened( name ) ) {
                wp.data.dispatch( 'core/editor' ).toggleEditorPanelOpened( name );
            }
        }, [] );
        var code = '[framegrid id="' + post.id + '"]';

        function copy() {
            ( window.framegridCopy ? window.framegridCopy( code ) : Promise.reject() ).then( function () {
                copiedState[ 1 ]( true );
                setTimeout( function () {
                    copiedState[ 1 ]( false );
                }, 2000 );
            }, function () {} );
        }

        return el( Panel, { name: 'framegrid-shortcode', title: __( 'Shortcode', 'framegrid' ), className: 'framegrid-shortcode-panel' },
            el( 'p', null, __( 'Paste this into Divi, another page builder, a widget or the classic editor to show this gallery.', 'framegrid' ) ),
            el( 'input', {
                type: 'text', readOnly: true, value: code, className: 'framegrid-copy__input code',
                'aria-label': __( 'Gallery shortcode', 'framegrid' ),
                onFocus: function ( event ) { event.target.select(); }
            } ),
            el( wp.components.Button, { variant: 'secondary', onClick: copy, style: { marginTop: '8px' } },
                copiedState[ 0 ] ? __( 'Copied', 'framegrid' ) : __( 'Copy shortcode', 'framegrid' ) ),
            post.status !== 'publish' && el( 'p', { className: 'description', style: { marginTop: '12px' } },
                __( 'Publish the gallery to show it to visitors. Until then, only people who can edit it will see it.', 'framegrid' ) )
        );
    }

    wp.plugins.registerPlugin( 'framegrid-shortcode', { render: ShortcodePanel, icon: 'format-gallery' } );
}( window.wp ) );
