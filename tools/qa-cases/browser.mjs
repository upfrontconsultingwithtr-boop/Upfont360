import { chromium } from 'playwright-core';
import { resolve } from 'node:path';

export const out=resolve(process.env.UPFRONT_QA_OUT || '.');
export const origin=process.env.UPFRONT_QA_ORIGIN || 'http://127.0.0.1:3938';
export function openChromium(args=[]) {
  const executablePath=process.env.UPFRONT_QA_CHROMIUM;
  const platformArgs=process.env.UPFRONT_QA_CHROMIUM_ARGS
    ? JSON.parse(process.env.UPFRONT_QA_CHROMIUM_ARGS) : [];
  return chromium.launch({headless:true,...(executablePath?{executablePath}:{}),args:[...platformArgs,...args]});
}
