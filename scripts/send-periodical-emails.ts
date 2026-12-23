#!/usr/bin/env node
/**
 * Standalone Periodical Marketing Email Dispatcher for GitHub Actions Runner
 * 
 * Avoids Vercel serverless execution limits and cron boundaries by running 
 * independently inside a scheduled GitHub Actions Runner.
 * 
 * Usage:
 *   npx tsx scripts/send-periodical-emails.ts [options]
 *   npm run send:marketing-emails -- --audience=all --limit=35
 * 
 * Options:
 *   --audience=all|applicants|recruiters|directors (default: all)
 *   --limit=<number>                               (default: 35 for free tier safety)
 *   --dry-run                                      (preview recipients without sending)
 *   --force                                        (override 7-day cooldown deduplication)
 *   --app-url=<url>                                (override base application domain)
 *   --help                                         (display help instructions)
 */

import dotenv from 'dotenv';
dotenv.config();

import { dispatchPeriodicalMarketingEmails } from '../src/services/marketingEmailService.js';
import { resolveAppUrl, normalizeActionUrl } from '../src/utils/urlHelper.js';

function parseArgs() {
  const args = process.argv.slice(2);
  let audience: 'all' | 'applicants' | 'recruiters' | 'directors' = 'all';
  let batchLimit = 35;
  let dryRun = false;
  let force = false;
  let cliAppUrl = '';

  for (const arg of args) {
    if (arg === '--help' || arg === '-h') {
      console.log(`
HireLink Periodical Marketing Email Runner
==========================================
Options:
  --audience=all|applicants|recruiters|directors   Target audience group
  --limit=N                                        Max emails to send in batch (default: 35)
  --dry-run                                        Preview run without sending via Resend
  --force                                          Send even if recipient contacted in last 7 days
  --app-url=URL                                    Explicit base URL domain (overrides APP_URL env)

Environment Variables / GitHub Actions Config:
  RESEND_API_KEY       (Required for live delivery via Resend)
  RESEND_FROM_EMAIL    (Optional sender address, default: HireLink <marketing@ndangira.rw>)
  APP_URL / APPURL     (Base application domain set by Vercel or GitHub Actions vars)
  CRON_SECRET          (Secret authentication token)
      `);
      process.exit(0);
    } else if (arg.startsWith('--audience=')) {
      const val = arg.split('=')[1].toLowerCase();
      if (['all', 'applicants', 'recruiters', 'directors'].includes(val)) {
        audience = val as any;
      }
    } else if (arg.startsWith('--limit=')) {
      const num = parseInt(arg.split('=')[1], 10);
      if (!isNaN(num) && num > 0) {
        batchLimit = num;
      }
    } else if (arg.startsWith('--app-url=')) {
      cliAppUrl = arg.split('=')[1].trim();
    } else if (arg === '--dry-run') {
      dryRun = true;
    } else if (arg === '--force') {
      force = true;
    }
  }

  return { audience, batchLimit, dryRun, force, cliAppUrl };
}

async function main() {
  const { audience, batchLimit, dryRun, force, cliAppUrl } = parseArgs();

  // Authoritative base domain detection (CLI flag -> process.env.APP_URL -> Vercel env -> fallback)
  const resolvedAppUrl = cliAppUrl 
    ? normalizeActionUrl(cliAppUrl) 
    : (process.env.APP_URL || process.env.APPURL ? normalizeActionUrl(process.env.APP_URL || process.env.APPURL) : resolveAppUrl());

  console.log(`\n========================================================`);
  console.log(`🚀 HIRELINK PERIODICAL EMAIL RUNNER - GITHUB ACTIONS`);
  console.log(`========================================================`);
  console.log(`Timestamp: ${new Date().toISOString()}`);
  console.log(`Audience:  ${audience.toUpperCase()}`);
  console.log(`Limit:     ${batchLimit}`);
  console.log(`Dry-Run:   ${dryRun}`);
  console.log(`Force:     ${force}`);
  console.log(`App URL:   ${resolvedAppUrl} (Target domain for all CTA buttons)`);
  console.log(`Resend:    ${process.env.RESEND_API_KEY ? 'Configured ✓' : 'Not Set (Simulation Mode) ⚠️'}`);
  console.log(`========================================================\n`);

  try {
    const summary = await dispatchPeriodicalMarketingEmails({
      audience,
      batchLimit,
      dryRun,
      force,
      runner: 'github_actions',
      appUrl: resolvedAppUrl
    });

    console.log(`\n========================================================`);
    console.log(`🏁 EXECUTION COMPLETED SUCCESSFULLY`);
    console.log(`Targeted:   ${summary.targetedCount}`);
    console.log(`Sent:       ${summary.sentCount}`);
    console.log(`Simulated:  ${summary.simulatedCount}`);
    console.log(`Cooldown:   ${summary.skippedCooldownCount}`);
    console.log(`Failed:     ${summary.failedCount}`);
    console.log(`Vacancies:  ${summary.vacanciesFeaturedCount} featured`);
    console.log(`Base Domain:${resolvedAppUrl}`);
    console.log(`========================================================\n`);

    if (summary.failedCount > 0 && summary.sentCount === 0 && !dryRun) {
      console.warn("⚠️ Warning: No emails were sent and errors occurred.");
    }

    process.exit(0);
  } catch (err: any) {
    console.error(`\n❌ FATAL RUNNER ERROR:`, err?.message || err);
    process.exit(1);
  }
}

main();
