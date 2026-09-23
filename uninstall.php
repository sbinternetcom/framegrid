<?php
/** Remove per-image FrameGrid meta. Images themselves are untouched. */
if ( ! defined( 'WP_UNINSTALL_PLUGIN' ) ) {
    exit;
}
delete_post_meta_by_key( '_framegrid_link' );
delete_post_meta_by_key( '_framegrid_filters' );
