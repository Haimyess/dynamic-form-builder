# Dynamic Form Builder V2

A split-panel form builder built with **Vue 3 + TypeScript + PrimeVue (Aura theme)**.

## 📁 File Structure

```
src/
├── components/
│   ├── DynamicFormBuilder.vue        ← Root component (Splitter layout)
│   ├── FormPreview.vue               ← Left panel: renders the live form
│   ├── FormBuilder.vue               ← Right panel: all builder features
│   └── builder/
│       ├── SectionEditor.vue         ← Collapsible section row w/ draggable fields
│       ├── FieldCard.vue             ← Compact field row in builder
│       ├── SectionDialog.vue         ← Add/edit section dialog
│       ├── FieldDialog.vue           ← Full field editor dialog (tabs)
│       ├── ConditionalLogicEditor.vue← AND/OR UI + JSON toggle
│       └── OptionsEditor.vue         ← Add/reorder field options
├── composables/
│   └── useYamlImport.ts              ← YAML DSL → canonical schema converter
├── types/
│   └── schema.ts                     ← All TypeScript interfaces
└── utils/
    └── nanoid.ts                     ← Lightweight ID generator
```

## 🚀 Setup

### 1. Install dependencies

```bash
# vuedraggable (Vue 3 compatible)
npm install vuedraggable@next

# js-yaml
npm install js-yaml
npm install -D @types/js-yaml

# @vueuse/core (if not already installed)
npm install @vueuse/core
```

### 2. Register the root component

In `App.vue` or whichever page you want:

```vue
<script setup lang="ts">
import DynamicFormBuilder from '@/components/DynamicFormBuilder.vue'
</script>

<template>
  <DynamicFormBuilder />
</template>
```

### 3. PrimeVue components used

Make sure these are registered (auto-import via `unplugin-vue-components` or manually):

- `Splitter`, `SplitterPanel`
- `Button`, `InputText`, `Textarea`, `Select`, `DatePicker`
- `Checkbox`, `RadioButton`, `FileUpload`, `InputNumber`
- `Dialog`, `Divider`, `Message`
- `Tabs`, `Tab`, `TabList`, `TabPanels`, `TabPanel`

---

## ✨ Features

### Preview (left panel)
- Renders a clean, minimal form card matching the reference design
- Reactive: updates instantly when "Apply to Preview" is pressed
- Supports: text, email, tel, number, date, textarea, select, checkbox group, radio group, file
- Conditional visibility (`visibleIf`) evaluated in real time
- Dynamic options (`dynamicOptions`) based on other field values
- Required logic (`requiredIf`) evaluated live

### Builder (right panel)

#### Visual Tab
- Add / edit / delete sections via dialog
- Drag & drop sections to reorder (uses `vuedraggable@next`)
- Inside each section: add / edit / delete fields
- Drag & drop fields within a section

#### JSON Tab
- Raw schema editing with JSON editor
- "Format" button to pretty-print
- Instant validation with error message

#### YAML Import Tab
- Paste a YAML DSL (see format below)
- Converted to canonical schema on import
- Example shown in collapsible panel

---

## 📄 YAML DSL Format

```yaml
title: My Form
description: Optional subtitle
submitLabel: Submit Form

sections:
  - title: Personal Information
    description: Optional section description
    collapsible: false
    fields:
      - id: first_name
        type: text
        label: First Name
        placeholder: Jane
        required: true
        colSpan: 6      # 1–12 (12 = full width)

      - id: email
        type: email
        label: Email Address
        required: true
        colSpan: 12

  - title: Department
    fields:
      - id: department
        type: select
        label: Department
        options:
          - label: Engineering
            value: engineering
          - label: Marketing
            value: marketing
          # Simple strings also work:
          # - Design

      - id: role_details
        type: textarea
        label: Role Description
        visibleIf:
          operator: AND
          conditions:
            - field: department
              op: eq
              value: engineering
```

---

## 🔧 Condition Operators

| Op | Meaning |
|----|---------|
| `eq` | equals |
| `neq` | not equals |
| `contains` | string contains |
| `notContains` | string does not contain |
| `gt` | greater than (numeric) |
| `lt` | less than (numeric) |
| `empty` | value is empty |
| `notEmpty` | value is not empty |

---

## 💾 Schema Persistence

The builder schema is persisted to `localStorage` via `@vueuse/core`'s `useStorage` (key: `dfb-schema`). The preview schema is only updated when "Apply to Preview" is clicked.

---

## 🎨 Design Notes

- Color palette: warm neutrals (#8b7355, #2c2a25, #f7f6f3)
- Font: DM Sans (falls back to Inter → system)
- No PrimeVue color overrides beyond border/focus — stays consistent with Aura theme
- Minimal card style matching the reference image (no colored backgrounds, subtle shadows)
