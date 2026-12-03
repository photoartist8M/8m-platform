import { readFile } from 'node:fs/promises'

const languages = ['de', 'en', 'fr', 'it', 'ja', 'nl']
const localeDirectoryUrl = new URL('../src/locales/', import.meta.url)

const flattenKeys = (value, prefix = '') =>
  Object.entries(value).flatMap(([key, child]) => {
    const fullKey = prefix ? `${prefix}.${key}` : key
    return child !== null && typeof child === 'object' && !Array.isArray(child)
      ? flattenKeys(child, fullKey)
      : [fullKey]
  })

const dictionaries = await Promise.all(
  languages.map(async (language) => {
    const file = new URL(`${language}/translation.json`, localeDirectoryUrl)
    const translation = JSON.parse(await readFile(file, 'utf8'))
    return [language, new Set(flattenKeys(translation))]
  }),
)

const allKeys = new Set(dictionaries.flatMap(([, keys]) => [...keys]))
let hasMissingKeys = false

for (const [language, keys] of dictionaries) {
  const missingKeys = [...allKeys].filter((key) => !keys.has(key)).sort()
  if (missingKeys.length > 0) {
    hasMissingKeys = true
    console.error(`${language}: missing ${missingKeys.length} translation key(s):`)
    for (const key of missingKeys) console.error(`  - ${key}`)
  }
}

if (hasMissingKeys) {
  process.exitCode = 1
} else {
  console.log(`All ${languages.length} languages have matching translation keys.`)
}
