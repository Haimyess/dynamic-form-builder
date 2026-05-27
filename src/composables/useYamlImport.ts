import type { FormSchema, FormSection, FormField, FieldType, FieldOption } from '../types/schema'
import { nanoid } from '../utils/nanoid'

/**
 * Converts a parsed YAML DSL object into the canonical FormSchema format.
 *
 * Expected YAML DSL shape:
 *
 * title: string
 * description?: string
 * submitLabel?: string
 * sections:
 *   - title: string
 *     description?: string
 *     collapsible?: boolean
 *     fields:
 *       - id?: string
 *         type: text | email | tel | number | date | textarea | select | ...
 *         label: string
 *         placeholder?: string
 *         helpText?: string
 *         required?: boolean
 *         disabled?: boolean
 *         colSpan?: 1-12
 *         options?: Array<{ label: string, value: string } | string>
 *         visibleIf?: { operator: AND|OR, conditions: [...] }
 *         requiredIf?: { operator: AND|OR, conditions: [...] }
 */
export function useYamlImport() {
  function convertYamlToSchema(raw: any): FormSchema {
    if (!raw || typeof raw !== 'object') {
      throw new Error('Invalid YAML: root must be an object')
    }

    const schema: FormSchema = {
      title: String(raw.title ?? 'Untitled Form'),
      description: raw.description ? String(raw.description) : undefined,
      submitLabel: raw.submitLabel ? String(raw.submitLabel) : 'Submit',
      sections: [],
    }

    if (!Array.isArray(raw.sections)) {
      throw new Error('Invalid YAML: "sections" must be an array')
    }

    schema.sections = raw.sections.map((rawSection: any, si: number): FormSection => {
      if (!rawSection || typeof rawSection !== 'object') {
        throw new Error(`Section at index ${si} is not an object`)
      }

      const section: FormSection = {
        id: rawSection.id ? String(rawSection.id) : `sec-${nanoid()}`,
        title: String(rawSection.title ?? `Section ${si + 1}`),
        description: rawSection.description ? String(rawSection.description) : undefined,
        collapsible: Boolean(rawSection.collapsible ?? false),
        fields: [],
      }

      if (rawSection.visibleIf) {
        section.visibleIf = rawSection.visibleIf
      }

      if (!Array.isArray(rawSection.fields)) {
        return section
      }

      section.fields = rawSection.fields.map((rawField: any, fi: number): FormField => {
        if (!rawField || typeof rawField !== 'object') {
          throw new Error(`Field at section ${si}, index ${fi} is not an object`)
        }

        // Normalize type
        const rawType = String(rawField.type ?? 'text').toLowerCase()
        const validTypes: FieldType[] = [
          'text', 'email', 'tel', 'number', 'date', 'textarea',
          'select', 'multiselect', 'checkbox', 'radio', 'file', 'hidden',
        ]
        const fieldType: FieldType = validTypes.includes(rawType as FieldType)
          ? (rawType as FieldType)
          : 'text'

        // Normalize options: accept string[] or { label, value }[]
        let options: FieldOption[] | undefined
        if (Array.isArray(rawField.options)) {
          options = rawField.options.map((opt: any) => {
            if (typeof opt === 'string') return { label: opt, value: opt }
            return { label: String(opt.label ?? opt.value ?? ''), value: String(opt.value ?? opt.label ?? '') }
          })
        }

        const field: FormField = {
          id: rawField.id ? String(rawField.id) : `f-${nanoid()}`,
          type: fieldType,
          label: String(rawField.label ?? rawField.id ?? `Field ${fi + 1}`),
          placeholder: rawField.placeholder ? String(rawField.placeholder) : undefined,
          helpText: rawField.helpText ?? rawField.help_text
            ? String(rawField.helpText ?? rawField.help_text)
            : undefined,
          required: Boolean(rawField.required ?? false),
          disabled: Boolean(rawField.disabled ?? false),
          colSpan: rawField.colSpan ?? rawField.col_span
            ? Number(rawField.colSpan ?? rawField.col_span)
            : 12,
          options,
        }

        if (rawField.defaultValue !== undefined || rawField.default !== undefined) {
          field.defaultValue = rawField.defaultValue ?? rawField.default
        }

        if (rawField.visibleIf) field.visibleIf = rawField.visibleIf
        if (rawField.requiredIf) field.requiredIf = rawField.requiredIf
        if (rawField.dynamicOptions) field.dynamicOptions = rawField.dynamicOptions

        if (rawField.validation) field.validation = rawField.validation

        return field
      })

      return section
    })

    return schema
  }

  return { convertYamlToSchema }
}
