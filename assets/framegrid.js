( function () {
    'use strict';

    var l10n = window.framegridL10n || {};
    var canDialog = typeof window.HTMLDialogElement === 'function';
    var EASE = 'cubic-bezier(.2, .7, .2, 1)';
    var lightbox;

    function t( key, fallback ) {
        return l10n[ key ] || fallback;
    }

    function each( list, fn ) {
        Array.prototype.forEach.call( list, fn );
    }

    function isShown( el ) {
        return ! el.closest( '[hidden], .fg-leaving' );
    }

    // Motion is skipped for visitors who prefer less of it, and where the Web Animations API is missing.
    function motionOK() {
        return typeof Element.prototype.animate === 'function'
            && ! ( window.matchMedia && window.matchMedia( '(prefers-reduced-motion: reduce)' ).matches );
    }

    // The keyframe that shrinks a full-size box (from) onto a thumbnail box (to), cropped like
    // the thumbnail's object-fit: cover. Elements using it need transform-origin: 0 0.
    function cropFrame( from, to, radius ) {
        var s = Math.max( to.width / from.width, to.height / from.height );
        var x = to.left + ( to.width - from.width * s ) / 2 - from.left;
        var y = to.top + ( to.height - from.height * s ) / 2 - from.top;
        var ix = ( from.width - to.width / s ) / 2;
        var iy = ( from.height - to.height / s ) / 2;
        return {
            transform: 'translate(' + x + 'px, ' + y + 'px) scale(' + s + ')',
            clipPath: 'inset(' + iy + 'px ' + ix + 'px round ' + ( radius / s ) + 'px)'
        };
    }
    var UNCROPPED = { transform: 'none', clipPath: 'inset(0px 0px round 0px)' };

    function onScreen( rect ) {
        return rect.width > 0 && rect.bottom > 0 && rect.right > 0 && rect.top < window.innerHeight && rect.left < window.innerWidth;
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
        var chrome = [ counter, caption, prev, next, close ];

        dialog.appendChild( stage );
        chrome.forEach( function ( el ) {
            dialog.appendChild( el );
        } );
        document.body.appendChild( dialog );

        var state = { links: [], index: 0, trigger: null, loaded: false, flying: false, closing: false };
        var anims = [];
        var ghost = null;

        function removeGhost() {
            if ( ghost ) {
                ghost.remove();
                ghost = null;
            }
        }

        // Stop every running animation and drop the stand-in thumbnail.
        function settle() {
            anims.forEach( function ( anim ) {
                anim.cancel();
            } );
            anims = [];
            state.flying = false;
            img.style.visibility = '';
            removeGhost();
        }

        function run( el, frames, options ) {
            var anim = el.animate( frames, options );
            anims.push( anim );
            return anim;
        }

        // Where the full image will sit: fitted inside the stage, never enlarged.
        function fit( link ) {
            var box = stage.getBoundingClientRect();
            var w = Number( link.dataset.fgWidth );
            var h = Number( link.dataset.fgHeight );
            if ( ! w || ! h || ! box.width || ! box.height ) {
                return null;
            }
            var s = Math.min( 1, box.width / w, box.height / h );
            return { left: box.left + ( box.width - w * s ) / 2, top: box.top + ( box.height - h * s ) / 2, width: w * s, height: h * s };
        }

        function radius( link ) {
            return parseFloat( getComputedStyle( link ).borderTopLeftRadius ) || 0;
        }

        // Fade the backdrop and controls in (on) or out.
        function fadeChrome( on, options ) {
            var dark = { backgroundColor: getComputedStyle( dialog ).backgroundColor };
            var clear = { backgroundColor: 'rgba(8, 8, 10, 0)' };
            run( dialog, on ? [ clear, dark ] : [ dark, clear ], options );
            chrome.forEach( function ( el ) {
                run( el, on ? [ { opacity: 0 }, { opacity: 1 } ] : [ { opacity: 1 }, { opacity: 0 } ], options );
            } );
        }

        function preload( link ) {
            var pre = new Image();
            if ( link.dataset.fgSrcset ) {
                pre.sizes = '100vw';
                pre.srcset = link.dataset.fgSrcset;
            }
            pre.src = link.href;
        }

        // dir: -1 or 1 slides the new image in from that side; 0 doesn't.
        function show( index, dir ) {
            var count = state.links.length;
            state.index = ( index + count ) % count;
            var link = state.links[ state.index ];
            var thumb = link.querySelector( 'img' );
            var slide = dir && motionOK();
            if ( dir ) {
                settle();
            }

            state.loaded = false;
            img.classList.add( 'is-loading' );
            img.onload = img.onerror = function () {
                img.classList.remove( 'is-loading' );
                state.loaded = true;
                if ( slide ) {
                    run( img, [ { opacity: 0, transform: 'translateX(' + ( dir * 40 ) + 'px)' }, { opacity: 1, transform: 'none' } ], { duration: 280, easing: EASE } );
                }
                // The stand-in thumbnail goes once the full image has faded in under it.
                if ( ghost && ! state.flying ) {
                    setTimeout( removeGhost, 220 );
                }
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

        // Grow the clicked thumbnail into place; it stands in until the full image loads.
        function flyIn( trigger ) {
            var thumb = trigger.querySelector( 'img' );
            var from = trigger.getBoundingClientRect();
            var to = fit( trigger );
            if ( ! thumb || ! to || ! onScreen( from ) ) {
                return;
            }
            ghost = new Image();
            ghost.className = 'fg-lightbox__ghost';
            ghost.alt = '';
            ghost.src = thumb.currentSrc || thumb.src;
            ghost.style.cssText = 'left:' + to.left + 'px;top:' + to.top + 'px;width:' + to.width + 'px;height:' + to.height + 'px';
            stage.after( ghost );
            img.style.visibility = 'hidden';
            state.flying = true;
            run( ghost, [ cropFrame( to, from, radius( trigger ) ), UNCROPPED ], { duration: 420, easing: EASE } ).onfinish = function () {
                state.flying = false;
                img.style.visibility = '';
                if ( state.loaded ) {
                    removeGhost();
                }
            };
        }

        function open( links, index, trigger ) {
            settle();
            state.links = links;
            state.trigger = trigger;
            show( index, 0 );
            document.documentElement.classList.add( 'fg-lightbox-open' );
            dialog.showModal();
            close.focus();
            if ( motionOK() ) {
                fadeChrome( true, { duration: 300, easing: 'ease' } );
                flyIn( trigger );
            }
        }

        // Shrink back into the thumbnail if it's on screen; otherwise fade out.
        function requestClose() {
            if ( ! dialog.open || state.closing ) {
                return;
            }
            settle();
            if ( ! motionOK() ) {
                dialog.close();
                return;
            }
            state.closing = true;
            var link = state.links[ state.index ];
            var to = link && isShown( link ) ? link.getBoundingClientRect() : null;
            var from = img.getBoundingClientRect();
            var options = { duration: 340, easing: EASE, fill: 'forwards' };
            fadeChrome( false, options );
            var anim = to && onScreen( to ) && state.loaded && from.width
                ? run( img, [ UNCROPPED, cropFrame( from, to, radius( link ) ) ], options )
                : run( img, [ { opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(.96)' } ], { duration: 220, easing: 'ease', fill: 'forwards' } );
            anim.onfinish = function () {
                dialog.close();
            };
        }

        dialog.addEventListener( 'close', function () {
            state.closing = false;
            settle();
            document.documentElement.classList.remove( 'fg-lightbox-open' );
            img.removeAttribute( 'src' );
            img.removeAttribute( 'srcset' );
            if ( state.trigger && document.contains( state.trigger ) ) {
                state.trigger.focus( { preventScroll: true } );
            }
        } );
        // Escape: animate out instead of closing at once.
        dialog.addEventListener( 'cancel', function ( event ) {
            event.preventDefault();
            requestClose();
        } );

        close.addEventListener( 'click', requestClose );
        prev.addEventListener( 'click', function () {
            show( state.index - 1, -1 );
        } );
        next.addEventListener( 'click', function () {
            show( state.index + 1, 1 );
        } );
        // Clicking the dark area around the image closes the viewer.
        stage.addEventListener( 'click', function ( event ) {
            if ( event.target === stage ) {
                requestClose();
            }
        } );
        dialog.addEventListener( 'keydown', function ( event ) {
            if ( state.links.length < 2 ) {
                return;
            }
            if ( event.key === 'ArrowLeft' ) {
                event.preventDefault();
                show( state.index - 1, -1 );
            } else if ( event.key === 'ArrowRight' ) {
                event.preventDefault();
                show( state.index + 1, 1 );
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
                var dir = dx < 0 ? 1 : -1;
                show( state.index + dir, dir );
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
            return ! item.hidden && ! item.classList.contains( 'fg-leaving' );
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

    // Mark an item as already animated in, without replaying its entrance transition.
    function reveal( item ) {
        if ( ! item.classList.contains( 'fg-in' ) ) {
            item.style.transition = 'none';
            item.classList.add( 'fg-in' );
            void item.offsetWidth;
            item.style.transition = '';
        }
    }

    function leave( item ) {
        item.hidden = true;
        item.classList.remove( 'fg-leaving' );
        item.style.left = item.style.top = item.style.width = '';
    }

    // Leaving images fade and shrink where they stand, staying ones glide to their
    // new places (FLIP) and newly shown ones grow in, all at once.
    function applyFilter( gallery, filter ) {
        var list = gallery.querySelector( '.framegrid__items' );
        var animate = motionOK();
        var leaving = [];
        var entering = [];
        var staying = [];

        // A click mid-animation jumps the previous one to its end first.
        ( gallery.fgPending || [] ).forEach( function ( pending ) {
            pending.anim.cancel();
            if ( pending.done ) {
                pending.done();
            }
        } );
        gallery.fgPending = [];

        each( list.children, function ( item ) {
            var tags = ( item.getAttribute( 'data-filters' ) || '' ).split( ' ' );
            var match = filter === '*' || tags.indexOf( filter ) !== -1;
            if ( item.hidden ) {
                if ( match ) {
                    entering.push( item );
                }
            } else {
                ( match ? staying : leaving ).push( item );
            }
        } );

        if ( animate ) {
            var firsts = staying.map( function ( item ) {
                return item.getBoundingClientRect();
            } );
            var spots = leaving.map( function ( item ) {
                return [ item.offsetLeft, item.offsetTop, item.offsetWidth ];
            } );
            leaving.forEach( function ( item, i ) {
                item.style.left = spots[ i ][ 0 ] + 'px';
                item.style.top = spots[ i ][ 1 ] + 'px';
                item.style.width = spots[ i ][ 2 ] + 'px';
                item.classList.add( 'fg-leaving' );
            } );
        } else {
            leaving.forEach( leave );
        }
        entering.forEach( function ( item ) {
            item.hidden = false;
            reveal( item );
        } );
        if ( gallery.classList.contains( 'framegrid--justified' ) ) {
            layoutJustified( gallery );
        }
        if ( ! animate ) {
            return;
        }

        var options = { duration: 400, easing: EASE };
        function track( anim, done ) {
            var pending = { anim: anim, done: done };
            gallery.fgPending.push( pending );
            anim.onfinish = function () {
                if ( pending.done ) {
                    pending.done();
                    pending.done = null;
                }
            };
        }
        staying.forEach( function ( item, i ) {
            var first = firsts[ i ];
            var last = item.getBoundingClientRect();
            var dx = first.left - last.left;
            var dy = first.top - last.top;
            var sx = last.width ? first.width / last.width : 1;
            var sy = last.height ? first.height / last.height : 1;
            if ( Math.abs( dx ) > 0.5 || Math.abs( dy ) > 0.5 || Math.abs( sx - 1 ) > 0.01 || Math.abs( sy - 1 ) > 0.01 ) {
                track( item.animate( [
                    { transformOrigin: '0 0', transform: 'translate(' + dx + 'px, ' + dy + 'px) scale(' + sx + ', ' + sy + ')' },
                    { transformOrigin: '0 0', transform: 'none' }
                ], options ) );
            }
        } );
        entering.forEach( function ( item ) {
            track( item.animate( [ { opacity: 0, transform: 'scale(.85)' }, { opacity: 1, transform: 'none' } ], options ) );
        } );
        leaving.forEach( function ( item ) {
            var fade = item.animate( [ { opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(.85)' } ], { duration: 260, easing: 'ease', fill: 'forwards' } );
            // Cancel the held end frame too, or the image would stay invisible when shown again.
            track( fade, function () {
                fade.cancel();
                leave( item );
            } );
        } );
    }

    document.addEventListener( 'click', function ( event ) {
        var control = event.target.closest ? event.target.closest( '.framegrid__filter' ) : null;
        var gallery = control ? control.closest( '[data-framegrid]' ) : null;
        if ( ! gallery ) {
            return;
        }
        each( gallery.querySelectorAll( '.framegrid__filter' ), function ( other ) {
            other.setAttribute( 'aria-pressed', other === control ? 'true' : 'false' );
        } );
        applyFilter( gallery, control.getAttribute( 'data-filter' ) );
    } );

    /* ---------- Per-gallery setup ---------- */

    function init() {
        var observer = 'IntersectionObserver' in window
            ? new IntersectionObserver( function ( entries ) {
                var batch = 0;
                entries.forEach( function ( entry ) {
                    if ( ! entry.isIntersecting ) {
                        return;
                    }
                    var item = entry.target;
                    // Images that come into view together enter one after another.
                    if ( item.closest( '.framegrid--stagger' ) ) {
                        item.style.transitionDelay = ( Math.min( batch++, 8 ) * 80 ) + 'ms';
                        setTimeout( function () {
                            item.style.transitionDelay = '';
                        }, 1400 );
                    }
                    item.classList.add( 'fg-in' );
                    observer.unobserve( item );
                } );
            }, { rootMargin: '0px 0px -8% 0px' } )
            : null;

        each( document.querySelectorAll( '[data-framegrid]' ), function ( gallery ) {
            var filters = gallery.querySelector( '.framegrid__filters' );
            if ( filters ) {
                filters.hidden = false;
            }
            if ( gallery.classList.contains( 'framegrid--justified' ) ) {
                watchJustified( gallery );
            }
            var animated = /\bframegrid--anim-(fade|rise|zoom|blur)\b/.test( gallery.className );
            if ( animated && observer ) {
                gallery.classList.add( 'fg-js' );
                each( gallery.querySelectorAll( '.framegrid__item' ), function ( item ) {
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
