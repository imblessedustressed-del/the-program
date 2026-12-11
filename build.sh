#!/bin/sh
# runner bundle the edge function downloads at run time (push to update the runner; no redeploy needed)
node_modules/.bin/esbuild runner/core.js --bundle --minify --format=iife --global-name=RUNNER --platform=neutral --main-fields=main,module --outfile=runner-bundle.js --log-level=warning
