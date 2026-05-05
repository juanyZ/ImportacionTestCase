/**
 * Intérprete de pasos para Playwright.
 * Los pasos del caso de uso pueden usar un mini-DSL para que Playwright los ejecute.
 *
 * Formato por línea (en action o expected):
 *   goto <url o path>           → page.goto(baseURL + path o url absoluta)
 *   click <selector>            → page.click(selector). Selector: CSS o "text=Texto"
 *   fill <selector> <value>     → page.fill(selector, value)
 *   select <selector> <value>   → page.selectOption(selector, value)
 *   check <selector>            → page.check(selector)
 *   uncheck <selector>          → page.uncheck(selector)
 *   assert text <selector> contains <text>  → expect(text).toContain(...)
 *   assert url contains <text>   → expect(page.url()).toContain(text)
 *   assert visible <selector>    → expect(locator).toBeVisible()
 *   wait <ms>                   → page.waitForTimeout(ms)
 *
 * Ejemplo de steps en el caso de uso:
 *   action: "goto /login"
 *   expected: "assert url contains login"
 *
 *   action: "fill [name=email] usuario@test.com"
 *   expected: "assert visible [data-testid=form]"
 */
export async function runStep(page, line, baseURL, variables = {}) {
  if (!line || typeof line !== 'string') return;
  const trimmed = line.trim();
  if (!trimmed) return;

  const interpolate = (s) => {
    let out = s;
    for (const [key, value] of Object.entries(variables)) {
      out = out.replace(new RegExp(`\\{\\{${key}\\}\\}`, 'g'), String(value));
    }
    return out;
  };

  const parts = trimmed.split(/\s+/);
  const cmd = (parts[0] || '').toLowerCase();
  const rest = trimmed.slice(cmd.length).trim();

  if (cmd === 'goto' || cmd === 'navigate') {
    let url = interpolate(rest);
    if (!url.startsWith('http')) url = new URL(url, baseURL).href;
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 15000 });
    return;
  }

  if (cmd === 'click') {
    const selector = parseSelector(rest);
    await page.click(selector, { timeout: 8000 });
    return;
  }

  if (cmd === 'fill') {
    const match = rest.match(/^(.+?)\s+(.+)$/s);
    if (!match) throw new Error(`fill requiere: selector valor. Obtuviste: ${rest}`);
    const selector = parseSelector(match[1].trim());
    const value = interpolate(match[2].trim());
    await page.fill(selector, value, { timeout: 5000 });
    return;
  }

  if (cmd === 'select') {
    const match = rest.match(/^(.+?)\s+(.+)$/s);
    if (!match) throw new Error(`select requiere: selector valor. Obtuviste: ${rest}`);
    const selector = parseSelector(match[1].trim());
    const value = interpolate(match[2].trim());
    await page.selectOption(selector, value, { timeout: 5000 });
    return;
  }

  if (cmd === 'check') {
    await page.check(parseSelector(rest), { timeout: 5000 });
    return;
  }

  if (cmd === 'uncheck') {
    await page.uncheck(parseSelector(rest), { timeout: 5000 });
    return;
  }

  if (cmd === 'assert') {
    const assertRest = rest.trim();
    if (assertRest.startsWith('text ') && assertRest.includes(' contains ')) {
      const [selPart, , ...textParts] = assertRest.split(' contains ');
      const selector = parseSelector(selPart.replace(/^text\s+/, '').trim());
      const expectedText = interpolate(textParts.join(' contains ').trim());
      const locator = page.locator(selector);
      await locator.waitFor({ state: 'visible', timeout: 5000 });
      const text = await locator.textContent();
      if (!text || !text.includes(expectedText)) {
        throw new Error(`Se esperaba que el texto contenga "${expectedText}". Obtenido: ${(text || '').slice(0, 200)}`);
      }
      return;
    }
    if (assertRest.startsWith('url contains ')) {
      const expected = interpolate(assertRest.replace(/^url contains\s+/, '').trim());
      const url = page.url();
      if (!url.includes(expected)) {
        throw new Error(`Se esperaba que la URL contenga "${expected}". Actual: ${url}`);
      }
      return;
    }
    if (assertRest.startsWith('visible ')) {
      const selector = parseSelector(assertRest.replace(/^visible\s+/, '').trim());
      await page.locator(selector).waitFor({ state: 'visible', timeout: 8000 });
      return;
    }
    throw new Error(`assert no reconocido: ${assertRest}. Use: assert text <sel> contains <text> | assert url contains <text> | assert visible <sel>`);
  }

  if (cmd === 'wait') {
    const ms = Math.min(parseInt(rest, 10) || 1000, 10000);
    await new Promise((r) => setTimeout(r, ms));
    return;
  }

  throw new Error(`Comando no reconocido: "${cmd}". Línea: ${trimmed}`);
}

function parseSelector(s) {
  const t = s.trim();
  if (t.startsWith('text=') || t.startsWith('css=')) return t;
  if (t.startsWith('"') && t.endsWith('"')) return `text=${t.slice(1, -1)}`;
  return t;
}

/**
 * Ejecuta la lista de pasos del caso de uso (cada paso: { action, expected }).
 * Las variables en testData (key=value por línea) se usan como {{key}} en las líneas.
 */
export async function runSteps(page, steps, baseURL, testData = '') {
  const variables = {};
  if (testData && typeof testData === 'string') {
    testData.split(/\r?\n/).forEach((line) => {
      const idx = line.indexOf('=');
      if (idx > 0) {
        const key = line.slice(0, idx).trim();
        const value = line.slice(idx + 1).trim();
        if (key) variables[key] = value;
      }
    });
  }

  const sorted = [...(steps || [])].sort((a, b) => (a.order || 0) - (b.order || 0));
  for (const step of sorted) {
    if (step.action) {
      await runStep(page, step.action, baseURL, variables);
    }
    if (step.expected) {
      await runStep(page, step.expected, baseURL, variables);
    }
  }
}
