( function () {
    'use strict';

    var __ = window.wp && window.wp.i18n ? window.wp.i18n.__ : function ( text ) { return text; };

    function fallbackCopy( text ) {
        var area = document.createElement( 'textarea' );
        area.value = text;
        area.setAttribute( 'readonly', '' );
        area.style.position = 'fixed';
        area.style.opacity = '0';
        document.body.appendChild( area );
        area.select();
        var ok = false;
        try {
            ok = document.execCommand( 'copy' );
        } catch ( e ) {}
        document.body.removeChild( area );
        return ok ? Promise.resolve() : Promise.reject();
    }

    // Shared with the editor panel script.
    window.framegridCopy = function ( text ) {
        if ( navigator.clipboard && window.isSecureContext ) {
            return navigator.clipboard.writeText( text ).catch( function () {
                return fallbackCopy( text );
            } );
        }
        return fallbackCopy( text );
    };

    document.addEventListener( 'click', function ( event ) {
        var button = event.target.closest ? event.target.closest( '.framegrid-copy__button' ) : null;
        if ( ! button ) {
            return;
        }
        var input = button.parentNode.querySelector( '.framegrid-copy__input' );
        window.framegridCopy( input.value ).then( function () {
            button.textContent = __( 'Copied', 'framegrid' );
        }, function () {
            input.select();
            button.textContent = __( 'Press Ctrl/Cmd+C', 'framegrid' );
        } );
        setTimeout( function () {
            button.textContent = __( 'Copy', 'framegrid' );
        }, 2000 );
    } );

    // Select the whole shortcode on focus so it's easy to copy by hand too.
    document.addEventListener( 'focusin', function ( event ) {
        if ( event.target.classList && event.target.classList.contains( 'framegrid-copy__input' ) ) {
            event.target.select();
        }
    } );
}() );
