import { AppLanguage } from "../../types/mindora";
import { SITE_EN } from "./en";
import { SITE_FR } from "./fr";
import type { SiteDictionary } from "./types";

export function siteStrings(lang: AppLanguage): SiteDictionary {
  return lang === AppLanguage.FR ? SITE_FR : SITE_EN;
}

export type { SiteDictionary, SiteFeatureItem } from "./types";
