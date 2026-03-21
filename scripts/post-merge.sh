#!/bin/bash
set -e
npm install
echo "create column" | npm run db:push
