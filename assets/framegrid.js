( function () {
    'use strict';

    var l10n = window.framegridL10n || {};
    var canDialog = typeof window.HTMLDialogElement === 'function';
    var lightbox;

    function t( key, fallback ) {
        return l10n[ key ] || fallback;
    }

    function isShown( el ) {
        return ! el.closest( '[hidden]' );
    }

    function icon( path ) {
        return '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="' + path + '"/></svg>';
    }

    function button( className, label, path ) {
        var el = document.createElement( 'button' );
        el.type = 'button';
        el.className = 'fg-lightbox__btn ' + className;
        el.setAttribute( 'aria-label', label );
        el.innerHTML = icon( path );
        return el;
    }

    /* ---------- Lightbox ---------- */

    function createLightbox() {
        var dialog = document.createElement( 'dialog' );
        dialog.className = 'fg-lightbox';
        dialog.setAttribute( 'aria-label', t( 'dialog', 'Image viewer' ) );

        var stage = document.createElement( 'div' );
        stage.className = 'fg-lightbox__stage';
        var img = document.createElement( 'img' );
        img.className = 'fg-lightbox__img';
        img.decoding = 'async';
        stage.appendChild( img );

        var caption = document.createElement( 'p' );
        caption.className = 'fg-lightbox__caption';
        caption.setAttribute( 'aria-live', 'polite' );
        var counter = document.createElement( 'div' );
        counter.className = 'fg-lightbox__counter';

        var close = button( 'fg-lightbox__close', t( 'close', 'Close' ), 'M6 6l12 12M18 6L6 18' );
        var prev = button( 'fg-lightbox__prev', t( 'previous', 'Previous image' ), 'M15 5l-7 7 7 7' );
        var next = button( 'fg-lightbox__next', t( 'next', 'Next image' ), 'M9 5l7 7-7 7' );

        dialog.appendChild( stage );
        dialog.appendChild( counter );
        dialog.appendChild( caption );
        dialog.appendChild( prev );
        dialog.appendChild( next );
        dialog.appendChild( close );
        document.body.appendChild( dialog );

        var state = { links: [], index: 0, trigger: null };

        function preload( link ) {
            var pre = new Image();
            if ( link.dataset.fgSrcset ) {
                pre.sizes = '100vw';
                pre.srcset = link.dataset.fgSrcset;
            }
            pre.src = link.href;
        }

        function show( index ) {
            var count = state.links.length;
            state.index = ( index + count ) % count;
            var link = state.links[ state.index ];
            var thumb = link.querySelector( 'img' );

            img.classList.add( 'is-loading' );
            img.onload = img.onerror = function () {
                img.classList.remove( 'is-loading' );
            };
            img.removeAttribute( 'srcset' );
            if ( link.dataset.fgWidth ) {
                img.width = Number( link.dataset.fgWidth );
                img.height = Number( link.dataset.fgHeight );
            }
            if ( link.dataset.fgSrcset ) {
                img.sizes = '100vw';
                img.srcset = link.dataset.fgSrcset;
            }
            img.src = link.href;
            img.alt = thumb ? thumb.alt : '';

            caption.textContent = link.dataset.fgCaption || '';
            counter.textContent = count > 1
                ? t( 'counter', '%1$s of %2$s' ).replace( '%1$s', state.index + 1 ).replace( '%2$s', count )
                : '';
            prev.hidden = next.hidden = count < 2;

            if ( count > 1 ) {
                preload( state.links[ ( state.index + 1 ) % count ] );
                preload( state.links[ ( state.index - 1 + count ) % count ] );
            }
        }

        function open( links, index, trigger ) {
            state.links = links;
            state.trigger = trigger;
            show( index );
            document.documentElement.classList.add( 'fg-lightbox-open' );
            dialog.showModal();
            close.focus();
        }

        dialog.addEventListener( 'close', function () {
            document.documentElement.classList.remove( 'fg-lightbox-open' );
            img.removeAttribute( 'src' );
            img.removeAttribute( 'srcset' );
            if ( state.trigger && document.contains( state.trigger ) ) {
                state.trigger.focus( { preventScroll: true } );
            }
        } );

        close.addEventListener( 'click', function () {
            dialog.close();
        } );
        prev.addEventListener( 'click', function () {
            show( state.index - 1 );
        } );
        next.addEventListener( 'click', function () {
            show( state.index + 1 );
        } );
        // Clicking the dark area around the image closes the viewer.
        stage.addEventListener( 'click', function ( event ) {
            if ( event.target === stage ) {
                dialog.close();
            }
        } );
        dialog.addEventListener( 'keydown', function ( event ) {
            if ( state.links.length < 2 ) {
                return;
            }
            if ( event.key === 'ArrowLeft' ) {
                event.preventDefault();
                show( state.index - 1 );
            } else if ( event.key === 'ArrowRight' ) {
                event.preventDefault();
                show( state.index + 1 );
            }
        } );

        // Horizontal swipe on touch screens.
        var startX = null;
        var startY = 0;
        stage.addEventListener( 'pointerdown', function ( event ) {
            if ( event.pointerType !== 'mouse' && event.isPrimary ) {
                startX = event.clientX;
                startY = event.clientY;
            }
        } );
        stage.addEventListener( 'pointerup', function ( event ) {
            if ( startX === null ) {
                return;
            }
            var dx = event.clientX - startX;
            var dy = event.clientY - startY;
            startX = null;
            if ( state.links.length > 1 && Math.abs( dx ) > 50 && Math.abs( dx ) > Math.abs( dy ) ) {
                show( state.index + ( dx < 0 ? 1 : -1 ) );
            }
        } );
        stage.addEventListener( 'pointercancel', function () {
            startX = null;
        } );

        return { open: open };
    }

    document.addEventListener( 'click', function ( event ) {
        if ( ! canDialog || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey ) {
            return;
        }
        var link = event.target.closest ? event.target.closest( 'a[data-fg-lightbox]' ) : null;
        var gallery = link ? link.closest( '[data-framegrid]' ) : null;
        if ( ! gallery ) {
            return;
        }
        event.preventDefault();

        var links = Array.prototype.filter.call( gallery.querySelectorAll( 'a[data-fg-lightbox]' ), isShown );
        lightbox = lightbox || createLightbox();
        lightbox.open( links, Math.max( 0, links.indexOf( link ) ), link );
    } );

    /* ---------- Justified rows ---------- */

    // CSS flex-wrap can only break rows greedily, which sometimes leaves one image
    // stretched across a row. Here each row either takes the next image and shrinks,
    // or leaves it for the next row and grows, whichever lands nearer the target height.
    function layoutJustified( gallery ) {
        var list = gallery.querySelector( '.framegrid__items' );
        var width = list.clientWidth;
        if ( ! width ) {
            return;
        }
        var gap = parseFloat( getComputedStyle( list ).columnGap ) || 0;
        var target = ( parseFloat( getComputedStyle( gallery ).getPropertyValue( '--fg-row-h' ) ) || 240 )
            * ( window.matchMedia( '(max-width: 600px)' ).matches ? 0.6 : 1 );
        var items = Array.prototype.filter.call( list.children, function ( item ) {
            return ! item.hidden;
        } );

        function size( row, height ) {
            row.forEach( function ( entry ) {
                // Floor to hundredths so rounding can never push the last image onto a new line.
                var basis = Math.floor( entry.ratio * height * 100 ) / 100;
                entry.item.style.flex = '0 0 ' + basis + 'px';
            } );
        }

        var row = [];
        var sum = 0;
        items.forEach( function ( item ) {
            var ratio = parseFloat( item.style.getPropertyValue( '--fg-r' ) ) || 1;
            row.push( { item: item, ratio: ratio } );
            sum += ratio;
            if ( sum * target + gap * ( row.length - 1 ) < width ) {
                return;
            }
            var withHeight = ( width - gap * ( row.length - 1 ) ) / sum;
            var withoutHeight = row.length > 1 ? ( width - gap * ( row.length - 2 ) ) / ( sum - ratio ) : Infinity;
            if ( Math.abs( withoutHeight - target ) < Math.abs( withHeight - target ) ) {
                var carried = row.pop();
                size( row, withoutHeight );
                row = [ carried ];
                sum = ratio;
            } else {
                size( row, withHeight );
                row = [];
                sum = 0;
            }
        } );
        // The last, incomplete row keeps the target height instead of stretching.
        size( row, target );
        gallery.classList.add( 'fg-justified-js' );
    }

    function watchJustified( gallery ) {
        var lastWidth = 0;
        function update() {
            var width = gallery.clientWidth;
            if ( width !== lastWidth ) {
                lastWidth = width;
                layoutJustified( gallery );
            }
        }
        if ( 'ResizeObserver' in window ) {
            new ResizeObserver( update ).observe( gallery );
        } else {
            window.addEventListener( 'resize', update );
        }
        update();
    }

    /* ---------- Filters ---------- */

    document.addEventListener( 'click', function ( event ) {
        var control = event.target.closest ? event.target.closest( '.framegrid__filter' ) : null;
        var gallery = control ? control.closest( '[data-framegrid]' ) : null;
        if ( ! gallery ) {
            return;
        }
        var filter = control.getAttribute( 'data-filter' );

        Array.prototype.forEach.call( gallery.querySelectorAll( '.framegrid__filter' ), function ( other ) {
            other.setAttribute( 'aria-pressed', other === control ? 'true' : 'false' );
        } );
        Array.prototype.forEach.call( gallery.querySelectorAll( '.framegrid__item' ), function ( item ) {
            var tags = ( item.getAttribute( 'data-filters' ) || '' ).split( ' ' );
            item.hidden = filter !== '*' && tags.indexOf( filter ) === -1;
            // Items revealed by filtering shouldn't wait for a scroll to animate in.
            if ( ! item.hidden ) {
                item.classList.add( 'fg-in' );
            }
        } );
        if ( gallery.classList.contains( 'framegrid--justified' ) ) {
            layoutJustified( gallery );
        }
    } );

    /* ---------- Per-gallery setup ---------- */

    function init() {
        var observer = 'IntersectionObserver' in window
            ? new IntersectionObserver( function ( entries ) {
                entries.forEach( function ( entry ) {
                    if ( entry.isIntersecting ) {
                        entry.target.classList.add( 'fg-in' );
                        observer.unobserve( entry.target );
                    }
                } );
            }, { rootMargin: '0px 0px -8% 0px' } )
            : null;

        Array.prototype.forEach.call( document.querySelectorAll( '[data-framegrid]' ), function ( gallery ) {
            var filters = gallery.querySelector( '.framegrid__filters' );
            if ( filters ) {
                filters.hidden = false;
            }
            if ( gallery.classList.contains( 'framegrid--justified' ) ) {
                watchJustified( gallery );
            }
            var animated = /\bframegrid--anim-(fade|rise)\b/.test( gallery.className );
            if ( animated && observer ) {
                gallery.classList.add( 'fg-js' );
                Array.prototype.forEach.call( gallery.querySelectorAll( '.framegrid__item' ), function ( item ) {
                    observer.observe( item );
                } );
            }
        } );
    }

    if ( document.readyState === 'loading' ) {
        document.addEventListener( 'DOMContentLoaded', init, { once: true } );
    } else {
        init();
    }
}() );
