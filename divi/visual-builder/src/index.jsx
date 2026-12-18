import metadata from './module.json';

// Modules render inside Divi's own React tree, so JSX and hooks must use Divi's copy
// (window.vendor.React), not the separate WordPress `react` global. Assigned once
// Divi's module library has loaded; see the registration hook below.
let React;

const hooks = window?.vendor?.wp?.hooks || window?.wp?.hooks;

const TOGGLES = [ 'randomOrder', 'lightboxCaptions', 'openInNewTab', 'showFilters', 'stagger' ];
const INTEGERS = [ 'columns', 'columnsTablet', 'columnsMobile', 'rowHeight', 'gap', 'radius', 'overlayOpacity' ];

// Mirrors FrameGridModule::gallery_settings() so the preview matches the front end.
// Values are typed to satisfy the block's attribute schema at the block-renderer endpoint.
const toBlockAttributes = ( attrs ) => {
    const out = {};
    Object.keys( metadata.attributes ).forEach( ( key ) => {
        if ( key === 'module' ) {
            return;
        }
        const fallback = metadata.attributes[ key ].default?.innerContent?.desktop?.value ?? '';
        out[ key ] = attrs?.[ key ]?.innerContent?.desktop?.value ?? fallback;
    } );
    TOGGLES.forEach( ( key ) => {
        out[ key ] = out[ key ] === 'on';
    } );
    INTEGERS.forEach( ( key ) => {
        const number = parseInt( out[ key ], 10 );
        if ( Number.isNaN( number ) ) {
            delete out[ key ];
        } else {
            out[ key ] = number;
        }
    } );
    out.images = String( out.images || '' ).split( ',' ).map( ( id ) => parseInt( id, 10 ) ).filter( ( id ) => id > 0 );
    return out;
};

// Render through the same PHP renderer the front end uses, via core's block-renderer endpoint.
const fetchPreview = ( attributes, signal ) => {
    const settings = window.divi?.data?.select?.( 'divi/settings' );
    const root = settings?.getSetting?.( 'urls' )?.restRootUrl;
    if ( ! root ) {
        return Promise.reject( new Error( 'REST API endpoint not found.' ) );
    }
    return window.fetch( `${ root.replace( /\/+$/, '' ) }/wp/v2/block-renderer/framegrid/gallery`, {
        method: 'POST',
        credentials: 'same-origin',
        signal,
        headers: {
            'Content-Type': 'application/json',
            'X-WP-Nonce': settings.getSetting( [ 'nonces', 'wp_rest', 'ALL' ], '' )
        },
        body: JSON.stringify( { context: 'edit', attributes } )
    } ).then( ( response ) => {
        if ( ! response.ok ) {
            throw new Error( `Preview request failed (${ response.status })` );
        }
        return response.json();
    } ).then( ( data ) => data?.rendered || '' );
};

const Preview = ( { attrs } ) => {
    const attributes = toBlockAttributes( attrs );
    const requestKey = JSON.stringify( attributes );
    const [ state, setState ] = React.useState( { html: '', error: false, loading: true } );
    const ref = React.useRef( null );

    React.useEffect( () => {
        if ( ! attributes.images.length ) {
            setState( { html: '', error: false, loading: false } );
            return undefined;
        }
        const controller = typeof AbortController === 'function' ? new AbortController() : null;
        // Debounce so dragging a range slider doesn't fire a request per step.
        const timer = setTimeout( () => {
            setState( ( previous ) => ( { ...previous, loading: true } ) );
            fetchPreview( attributes, controller?.signal )
                .then( ( html ) => setState( { html, error: false, loading: false } ) )
                .catch( ( error ) => {
                    if ( error?.name !== 'AbortError' ) {
                        setState( { html: '', error: true, loading: false } );
                    }
                } );
        }, 250 );
        return () => {
            clearTimeout( timer );
            controller?.abort();
        };
    }, [ requestKey ] );

    // Filter buttons wait for the front-end script, which doesn't run in the builder.
    React.useEffect( () => {
        const filters = ref.current?.querySelector( '.framegrid__filters' );
        if ( filters ) {
            filters.hidden = false;
        }
    }, [ state.html ] );

    if ( ! attributes.images.length ) {
        return <div className="framegrid-divi-placeholder">Choose images in the module settings to build your gallery.</div>;
    }
    if ( state.error ) {
        return <div className="framegrid-divi-placeholder">The gallery preview couldn’t load. It will still display on the published page.</div>;
    }
    if ( ! state.html ) {
        return <div className="framegrid-divi-placeholder">Loading gallery…</div>;
    }
    return (
        <div
            ref={ ref }
            className="framegrid-divi-preview"
            style={ { opacity: state.loading ? 0.6 : 1, transition: 'opacity .2s' } }
            // Keep clicks in the builder from following image links.
            onClickCapture={ ( event ) => event.preventDefault() }
            dangerouslySetInnerHTML={ { __html: state.html } }
        />
    );
};

// Deferred until Divi's own module library is guaranteed to have loaded, so
// window.divi.module/moduleLibrary are never destructured before they exist.
hooks?.addAction && hooks.addAction( 'divi.moduleLibrary.registerModuleLibraryStore.after', 'framegrid.divi5', () => {
    const { ModuleContainer, StyleContainer, elementClassnames } = window.divi?.module || {};
    const { registerModule } = window.divi?.moduleLibrary || {};
    React = window.vendor?.React;
    if ( ! ( React && ModuleContainer && StyleContainer && elementClassnames && registerModule ) ) {
        return;
    }

    const ModuleStyles = ( { elements, settings, mode, state, noStyleTag } ) => (
        <StyleContainer mode={ mode } state={ state } noStyleTag={ noStyleTag }>
            { elements.style( { attrName: 'module', styleProps: { disabledOn: { disabledModuleVisibility: settings?.disabledModuleVisibility } } } ) }
        </StyleContainer>
    );

    const moduleClassnames = ( { classnamesInstance, attrs } ) => {
        classnamesInstance.add( elementClassnames( { attrs: attrs?.module?.decoration ?? {} } ) );
    };

    const ModuleScriptData = ( { elements } ) => elements.scriptData( { attrName: 'module' } );

    const Edit = ( { attrs, id, name, elements } ) => (
        <ModuleContainer
            attrs={ attrs }
            elements={ elements }
            id={ id }
            moduleClassName="framegrid_divi_module"
            name={ name }
            scriptDataComponent={ ModuleScriptData }
            stylesComponent={ ModuleStyles }
            classnamesFunction={ moduleClassnames }
        >
            { elements.styleComponents( { attrName: 'module' } ) }
            <Preview attrs={ attrs } />
        </ModuleContainer>
    );

    registerModule( metadata, { metadata, renderers: { edit: Edit } } );
} );
