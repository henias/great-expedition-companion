/* GEC localization: presentation only. Game state and report schemas remain canonical. */
(function (global) {
  "use strict";
  const PREF = "great-expedition-language-v1";
  const packs = new Map([["pl", { label: "Polski", locale: "pl-PL", messages: {}, patterns: [], catalog: {} }]]);
  const dictionaries = new Map();
  const textSources = new WeakMap(), attributeSources = new WeakMap();
  const translatableAttributes = ["aria-label", "placeholder", "title"];
  const skippedTags = new Set(["SCRIPT","STYLE","TEXTAREA","PRE","CODE","SVG","OPTION"]);
  let language = "pl", catalogue = {}, effectRenderer = null, observer = null, selector = null;
  let initialized = false;
  const normalize = value => String(value).replace(/\s+/gu, " ").trim();
  const regexEscape = value => value.replace(/[.*+?^\$\{\}()|[\]\\]/g, "\\$&");
  function addCatalog(source, translations, dictionary) {
    if (typeof source === "string" && typeof translations === "string") {
      dictionary.set(normalize(source), translations);
    } else if (source && translations && typeof source === "object" && typeof translations === "object") {
      for (const [key, value] of Object.entries(translations)) {
        if (Object.hasOwn(source, key)) addCatalog(source[key], value, dictionary);
      }
    }
  }
  function compilePattern([source, target]) {
    const keys = [];
    let pattern = "", position = 0;
    for (const match of normalize(source).matchAll(/\{(\d+)\}/g)) {
      pattern += regexEscape(normalize(source).slice(position, match.index)) + "(.+?)";
      keys.push(Number(match[1]));
      position = match.index + match[0].length;
    }
    pattern += regexEscape(normalize(source).slice(position));
    return { re: new RegExp("^" + pattern + "$", "u"), keys, target, weight: pattern.length - keys.length * 5 };
  }
  function rebuild() {
    dictionaries.clear();
    for (const [code, pack] of packs) {
      const exact = new Map(Object.entries(pack.messages || {}).map(([key, value]) => [normalize(key), value]));
      addCatalog(catalogue, pack.catalog || {}, exact);
      const patterns = (pack.patterns || []).map(compilePattern).sort((a,b) => b.weight - a.weight);
      dictionaries.set(code, { exact, patterns });
    }
  }
  function register(code, pack) {
    if (!/^[a-z]{2,3}(?:-[a-zA-Z0-9]+)*$/.test(code) || !pack?.label || !pack?.locale)
      throw new Error("Invalid locale pack");
    packs.set(code, pack);
    rebuild();
    if (selector) fillSelector();
  }
  function bindCatalog(value) {
    catalogue = value;
    rebuild();
  }
  function translate(source, depth = 0) {
    if (source === null || source === undefined || language === "pl" || depth > 4) return source;
    const raw = String(source), key = normalize(raw);
    if (!key) return raw;
    const dict = dictionaries.get(language);
    if (!dict) return raw;
    let result = dict.exact.get(key);
    if (result === undefined) {
      for (const {re,keys,target} of dict.patterns) {
        const match = key.match(re);
        if (!match) continue;
        const values = {};
        keys.forEach((index,i) => { values[index] = translate(match[i+1],depth+1); });
        result = target.replace(/\{(\d+)\}/g, (_,index) => values[index] ?? "");
        break;
      }
    }
    if (result === undefined && key.includes(" · ")) {
      const parts = key.split(" · ");
      const translated = parts.map(part => translate(part,depth+1));
      if (translated.some((part,i) => part !== parts[i])) result = translated.join(" · ");
    }
    if (result === undefined) return raw;
    return raw.match(/^\s*/u)[0] + result + raw.match(/\s*$/u)[0];
  }
  function translateLines(text) {
    return String(text).split("\n").map(line => {
      const bullet = line.match(/^(\s*•\s*)/u);
      return bullet ? bullet[1] + translate(line.slice(bullet[1].length)) : translate(line);
    }).join("\n");
  }
  function shouldSkip(element) {
    return !!(element && (skippedTags.has(element.tagName) && element.tagName !== "OPTION" ||
      element.hasAttribute?.("data-no-i18n")));
  }
  function isInsideSkipped(node) {
    let element = node.nodeType === 1 ? node : node.parentElement;
    while (element) {
      if (shouldSkip(element) || element.hasAttribute?.("data-i18n-effect")) return true;
      element = element.parentElement;
    }
    return false;
  }
  function localizeText(node) {
    const previous = textSources.get(node);
    const source = previous && previous.output === node.data ? previous.source : node.data;
    const output = translate(source);
    textSources.set(node,{source,output});
    if (node.data !== output) node.data = output;
  }
  function localizeAttributes(element) {
    let cache = attributeSources.get(element);
    if (!cache) { cache = new Map(); attributeSources.set(element,cache); }
    for (const name of translatableAttributes) {
      const value = element.getAttribute(name);
      if (value === null) { cache.delete(name); continue; }
      const previous = cache.get(name);
      const source = previous && previous.output === value ? previous.source : value;
      const output = translate(source);
      cache.set(name,{source,output});
      if (value !== output) element.setAttribute(name,output);
    }
  }
  function localizeTree(root, nested = false) {
    if (!root || (!nested && root.nodeType !== 9 && root.nodeType !== 11 && isInsideSkipped(root.parentElement || root))) return;
    if (root.nodeType === 3) { localizeText(root); return; }
    if (root.nodeType === 1) {
      if (root.tagName === "TEXTAREA") { localizeAttributes(root); return; }
      if (shouldSkip(root)) return;
      if (root.hasAttribute("data-i18n-effect")) {
        if (effectRenderer && root.getAttribute("data-i18n-rendered") !== language) {
          root.setAttribute("data-i18n-rendered",language);
          root.innerHTML = effectRenderer(root.getAttribute("data-i18n-effect"), root.getAttribute("data-i18n-kind")==="event");
        }
        return;
      }
      if (root.hasAttribute("data-i18n-date")) {
        const date = new Date(root.getAttribute("data-i18n-date"));
        if (Number.isFinite(date.getTime())) {
          const value = date.toLocaleString(packs.get(language).locale,{dateStyle:"medium",timeStyle:"short"});
          if (root.textContent !== value) root.textContent = value;
        }
        return;
      }
      localizeAttributes(root);
    }
    for (const child of Array.from(root.childNodes || [])) localizeTree(child,true);
  }
  function fillSelector() {
    if (!selector) return;
    selector.replaceChildren(...Array.from(packs,([code, pack]) => {
      const option = global.document.createElement("option");
      option.value = code;
      option.textContent = pack.label;
      return option;
    }));
    selector.value = language;
  }
  function setLanguage(code, persist = true) {
    if (!packs.has(code)) return false;
    language = code;
    if (persist) {
      try { global.localStorage.setItem(PREF,code); } catch {}
      try {
        const url = new URL(global.location.href);
        if (url.searchParams.has("lang")) {
          url.searchParams.set("lang",code);
          global.history.replaceState(null,"",url.href);
        }
      } catch {}
    }
    if (global.document?.documentElement) global.document.documentElement.lang = code;
    if (selector) selector.value = code;
    if (global.document?.body) localizeTree(global.document.body);
    return true;
  }
  function init() {
    if (initialized) return;
    initialized = true;
    let query, saved;
    try { query = new URL(global.location.href).searchParams.get("lang"); } catch {}
    try { saved = global.localStorage.getItem(PREF); } catch {}
    const browser = (global.navigator?.languages || [global.navigator?.language || "pl"])
      .flatMap(value => [value, value.toLowerCase(), value.toLowerCase().split("-")[0]]).find(code => packs.has(code));
    const choice = [query,saved,browser,"en","pl"].find(code => packs.has(code));
    if (global.document?.getElementById) {
      selector = global.document.getElementById("gec-language");
      if (selector) {
        fillSelector();
        selector.addEventListener("change",() => setLanguage(selector.value));
      }
    }
    setLanguage(choice,!!query && packs.has(query));
    if (global.MutationObserver && global.document?.body) {
      observer = new global.MutationObserver(records => {
        for (const record of records) {
          if (record.type === "childList") {
            if (isInsideSkipped(record.target) || record.target.hasAttribute?.("data-i18n-date")) continue;
            for (const node of record.addedNodes) localizeTree(node);
          } else if (!isInsideSkipped(record.target)) {
            localizeTree(record.target);
          }
        }
      });
      observer.observe(global.document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:translatableAttributes});
    }
  }
  rebuild();
  global.GEC_I18N = Object.freeze({
    register, bindCatalog, init, t:translate, lines:translateLines, setLanguage,
    localize:localizeTree,
    setEffectRenderer(fn) { effectRenderer = fn; },
    get language() { return language; },
    get locale() { return packs.get(language).locale; },
    get languages() { return Array.from(packs,([code,pack]) => ({code,label:pack.label})); }
  });
})(typeof window !== "undefined" ? window : globalThis);
