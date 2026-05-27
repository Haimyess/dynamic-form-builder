<script setup lang="ts">
import { ref, watch, computed } from 'vue'
import Select from 'primevue/select'
import InputText from 'primevue/inputtext'
import Button from 'primevue/button'
import Textarea from 'primevue/textarea'
import type { ConditionalLogic, FormField, LogicOperator, ConditionOp } from '../../types/schema'

const props = defineProps<{
  modelValue?: ConditionalLogic
  availableFields: FormField[]
}>()

const emit = defineEmits<{
  'update:modelValue': [val: ConditionalLogic | undefined]
}>()

const localLogic = ref<ConditionalLogic>(
  props.modelValue ? JSON.parse(JSON.stringify(props.modelValue)) : { operator: 'AND', conditions: [] }
)
const activeMode = ref('ui')
const jsonText = ref('')
const jsonError = ref('')

watch(
  () => props.modelValue,
  (val) => {
    localLogic.value = val ? JSON.parse(JSON.stringify(val)) : { operator: 'AND', conditions: [] }
  },
  { immediate: true }
)

watch(localLogic, (val) => {
  emit('update:modelValue', val.conditions.length > 0 ? { ...val } : undefined)
}, { deep: true })

const OPERATORS: { label: string; value: LogicOperator }[] = [
  { label: 'ALL conditions (AND)', value: 'AND' },
  { label: 'ANY condition (OR)', value: 'OR' },
]

const CONDITION_OPS: { label: string; value: ConditionOp }[] = [
  { label: 'equals', value: 'eq' },
  { label: 'not equals', value: 'neq' },
  { label: 'contains', value: 'contains' },
  { label: 'not contains', value: 'notContains' },
  { label: 'greater than', value: 'gt' },
  { label: 'less than', value: 'lt' },
  { label: 'is empty', value: 'empty' },
  { label: 'is not empty', value: 'notEmpty' },
]

const needsValue = (op: ConditionOp) => !['empty', 'notEmpty'].includes(op)

const fieldOptions = computed(() =>
  props.availableFields.map((f) => ({ label: f.label || f.id, value: f.id }))
)

function addCondition() {
  localLogic.value.conditions.push({ field: '', op: 'eq', value: '' })
}

function removeCondition(idx: number) {
  localLogic.value.conditions.splice(idx, 1)
}

function clearAll() {
  localLogic.value.conditions = []
  emit('update:modelValue', undefined)
}

function syncJson() {
  jsonText.value = JSON.stringify(localLogic.value, null, 2)
  jsonError.value = ''
}

function applyJson() {
  try {
    const parsed = JSON.parse(jsonText.value)
    localLogic.value = parsed
    jsonError.value = ''
  } catch (e: any) {
    jsonError.value = e.message
  }
}

watch(activeMode, (m) => {
  if (m === 'json') syncJson()
})
</script>

<template>
  <div class="logic-editor">
    <div class="mode-bar">
      <button :class="['mode-btn', { active: activeMode === 'ui' }]" @click="activeMode = 'ui'">UI Builder</button>
      <button :class="['mode-btn', { active: activeMode === 'json' }]" @click="activeMode = 'json'">JSON</button>
      <span class="conditions-count" v-if="localLogic.conditions.length > 0">
        {{ localLogic.conditions.length }} condition{{ localLogic.conditions.length !== 1 ? 's' : '' }}
      </span>
    </div>

    <div v-if="activeMode === 'ui'" class="ui-mode">
      <div v-if="localLogic.conditions.length > 1" class="operator-row">
        <span class="operator-label">Match</span>
        <Select v-model="localLogic.operator" :options="OPERATORS" optionLabel="label" optionValue="value" class="operator-select" />
      </div>

      <div class="conditions-list">
        <div v-for="(cond, idx) in localLogic.conditions" :key="idx" class="condition-row">
          <Select v-model="cond.field" :options="fieldOptions" optionLabel="label" optionValue="value" placeholder="Field" class="cond-field" />
          <Select v-model="cond.op" :options="CONDITION_OPS" optionLabel="label" optionValue="value" class="cond-op" />
          <InputText v-if="needsValue(cond.op)" v-model="(cond as any).value" placeholder="Value" class="cond-value" />
          <span v-else class="cond-no-value">—</span>
          <Button icon="pi pi-times" text rounded size="small" class="remove-cond-btn" @click="removeCondition(idx)" />
        </div>
        <div v-if="localLogic.conditions.length === 0" class="no-conditions">No conditions — always visible.</div>
      </div>

      <div class="logic-footer">
        <button class="add-cond-btn" @click="addCondition"><i class="pi pi-plus" /> Add Condition</button>
        <button v-if="localLogic.conditions.length > 0" class="clear-btn" @click="clearAll">Clear All</button>
      </div>
    </div>

    <div v-else class="json-mode">
      <div v-if="jsonError" class="json-error">{{ jsonError }}</div>
      <Textarea v-model="jsonText" rows="7" class="logic-json-editor" spellcheck="false" />
      <div class="json-mode-actions">
        <button class="json-apply-btn" @click="applyJson">Apply</button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.logic-editor { background:#f7f6f3; border:1px solid #ece9e2; border-radius:6px; padding:.65rem; display:flex; flex-direction:column; gap:.5rem; }
.mode-bar { display:flex; align-items:center; gap:.3rem; }
.mode-btn { font-size:.72rem; font-weight:500; padding:3px 8px; border-radius:4px; border:1px solid #ddd9d1; background:#fff; color:#7a7468; cursor:pointer; }
.mode-btn.active { background:#2c2a25; color:#fff; border-color:#2c2a25; }
.conditions-count { margin-left:auto; font-size:.7rem; color:#7a7468; }
.operator-row { display:flex; align-items:center; gap:.5rem; }
.operator-label { font-size:.75rem; font-weight:500; color:#3d3b35; white-space:nowrap; }
:deep(.operator-select) { font-size:.78rem; }
.conditions-list { display:flex; flex-direction:column; gap:.4rem; }
.condition-row { display:flex; align-items:center; gap:.4rem; flex-wrap:wrap; }
:deep(.cond-field) { flex:2; min-width:100px; font-size:.78rem; }
:deep(.cond-op) { flex:1.5; min-width:90px; font-size:.78rem; }
:deep(.cond-value.p-inputtext) { flex:1.5; min-width:80px; font-size:.78rem; padding:.3rem .5rem; }
.cond-no-value { flex:1.5; min-width:80px; font-size:.75rem; color:#ccc6ba; text-align:center; }
:deep(.remove-cond-btn.p-button) { color:#ccc6ba; width:24px; height:24px; flex-shrink:0; }
:deep(.remove-cond-btn.p-button:hover) { color:#b05a3a !important; background:#fdf1ec !important; }
.no-conditions { font-size:.75rem; color:#ccc6ba; text-align:center; padding:.5rem; }
.logic-footer { display:flex; gap:.5rem; align-items:center; }
.add-cond-btn { display:flex; align-items:center; gap:.3rem; font-size:.73rem; font-weight:500; color:#4a72c4; background:transparent; border:1px dashed #a0b5e0; border-radius:4px; padding:4px 8px; cursor:pointer; }
.add-cond-btn:hover { background:#eef3fd; }
.add-cond-btn i { font-size:.65rem; }
.clear-btn { font-size:.72rem; color:#b05a3a; background:transparent; border:none; cursor:pointer; padding:4px 6px; border-radius:4px; }
.clear-btn:hover { background:#fdf1ec; }
.json-error { font-size:.73rem; color:#b05a3a; background:#fdf1ec; padding:4px 8px; border-radius:4px; }
:deep(.logic-json-editor.p-textarea) { font-family:'JetBrains Mono','Fira Code',monospace; font-size:.73rem; width:100%; background:#fff; border-color:#ddd9d1; border-radius:5px; }
.json-mode-actions { display:flex; justify-content:flex-end; }
.json-apply-btn { font-size:.75rem; font-weight:600; padding:5px 12px; background:#2c2a25; color:#fff; border:none; border-radius:5px; cursor:pointer; }
.json-apply-btn:hover { background:#1a1917; }
</style>
