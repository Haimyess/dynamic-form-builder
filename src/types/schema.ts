export type FieldType =
  | 'text'
  | 'email'
  | 'tel'
  | 'number'
  | 'date'
  | 'textarea'
  | 'select'
  | 'multiselect'
  | 'checkbox'
  | 'radio'
  | 'file'
  | 'hidden'

export interface FieldOption {
  label: string
  value: string
  dot?: string
  desc?: string
}

export type LogicOperator = 'AND' | 'OR'
export type ConditionOp = 'eq' | 'neq' | 'contains' | 'notContains' | 'gt' | 'lt' | 'empty' | 'notEmpty'

export interface Condition {
  field: string
  op: ConditionOp
  value?: string | number | boolean
}

export interface ConditionalLogic {
  operator: LogicOperator
  conditions: Condition[]
}

export interface DynamicOptionsConfig {
  dependsOn: string
  map: Record<string, FieldOption[]>
}

export interface FormField {
  id: string
  type: FieldType
  label: string
  placeholder?: string
  helpText?: string
  required?: boolean
  disabled?: boolean
  colSpan?: number  // 1–12 grid columns
  options?: FieldOption[]
  defaultValue?: string | boolean | string[]
  visibleIf?: ConditionalLogic
  requiredIf?: ConditionalLogic
  dynamicOptions?: DynamicOptionsConfig
  validation?: {
    min?: number
    max?: number
    minLength?: number
    maxLength?: number
    pattern?: string
    patternMessage?: string
  }
}

export interface FormSection {
  id: string
  title: string
  description?: string
  collapsible?: boolean
  visibleIf?: ConditionalLogic
  fields: FormField[]
}

export interface FormSchema {
  title: string
  description?: string
  logo?: string
  sections: FormSection[]
  submitLabel?: string
}
