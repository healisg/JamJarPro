#!/bin/bash
# Post-merge setup script — runs automatically after every task merge.
# Installs/updates npm dependencies so the app is always ready to run.
# Configured in .replit [postMerge] and managed by the Replit platform.
npm install
# Database schema sync will be handled separately if needed
exit 0
