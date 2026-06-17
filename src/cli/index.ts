#!/usr/bin/env node
import { Command } from 'commander'
import { generateCommand } from './commands/generate.js'
import { syncCommand } from './commands/sync.js'

const program = new Command()

program
  .name('dataverse-orm')
  .description('Dataverse ORM — define tables with TypeScript decorators, auto-provision & generate types')
  .version('1.0.0')

program.addCommand(generateCommand)
program.addCommand(syncCommand)

program.parseAsync(process.argv)
