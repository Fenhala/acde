#!/usr/bin/env node
import { runLinterCli } from '@/lib/linter/cli'

runLinterCli(process.argv.slice(2))
    .then((code) => process.exit(code))
    .catch((e) => {
        console.error(e)
        process.exit(3)
    })