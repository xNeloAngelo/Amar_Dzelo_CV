import React, { createContext, useContext, useEffect, useState } from 'react';
import { languages, strings, localModules, translate } from './locale';
import { careerTimeline } from './timeline';
import profile from './profile.json';

const locales = Object.fromEntries(
    Object.entries(strings).map(([lang, t]) =>
    {
        const data = translate(profile, lang);
        const timeline = careerTimeline(data);
        const years = timeline.map((point) => point.year);

        return [lang, { lang, t, modules: localModules(t), data, timeline, years }];
    })
);

const Locale = createContext(locales.en);

export const useLocale = () => useContext(Locale);
const key = 'cv-vault.language';

export function LanguageProvider({ children })
{
    const [lang, set] = useState(() =>
    {
        try
        {
            const saved = localStorage.getItem(key);

            if (Object.hasOwn(languages, saved))
            {
                return saved;
            }
        }
        catch
        {}

        return 'en';
    });

    useEffect(() =>
    {
        document.documentElement.lang = lang;
        document.querySelector('meta[name=description]').content = strings[lang].description;

        try
        {
            localStorage.setItem(key, lang);
        }
        catch
        {}
    }, [lang]);

    return <Locale.Provider value={{ ...locales[lang], set }}>{children}</Locale.Provider>;
}

export function Language()
{
    const { lang, t, set } = useLocale();

    return (
        <label className="language">
            <span aria-hidden="true">{lang.toUpperCase()} ▾</span>
            <select
                value={lang}
                onChange={(e) => set(e.target.value)}
                title={t.language}
                aria-label={t.language}
            >
                {Object.entries(languages).map(([id, name]) => (
                    <option lang={id} value={id} key={id}>
                        {name}
                    </option>
                ))}
            </select>
        </label>
    );
}
