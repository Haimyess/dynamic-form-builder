<script setup lang="ts">
import InputText from 'primevue/inputtext'
import Button from 'primevue/button'
import draggable from 'vuedraggable'
import type { FieldOption } from '../../types/schema'

const props = defineProps<{ modelValue?: FieldOption[] }>()
const emit = defineEmits<{ 'update:modelValue': [opts: FieldOption[]] }>()

function addOption() {
  emit('update:modelValue', [...(props.modelValue ?? []), { label: '', value: '' }])
}

function removeOption(idx: number) {
  const updated = [...(props.modelValue ?? [])]
  updated.splice(idx, 1)
  emit('update:modelValue', updated)
}

function updateLabel(idx: number, val: string | undefined) {
  const updated = [...(props.modelValue ?? [])]
  updated[idx] = { ...updated[idx], label: val ?? '' }
  emit('update:modelValue', updated)
}

function updateValue(idx: number, val: string | undefined) {
  const updated = [...(props.modelValue ?? [])]
  updated[idx] = { ...updated[idx], value: val ?? '' }
  emit('update:modelValue', updated)
}
</script>

<template>
  <div class="options-editor">
    <div class="options-header">
      <span class="col-label">Label</span>
      <span class="col-value">Value</span>
    </div>

    <draggable :list="modelValue ?? []" item-key="value" handle=".opt-drag" ghost-class="opt-ghost"
      tag="div" class="options-list" @end="emit('update:modelValue', modelValue ?? [])">
      <template #item="{ element: opt, index: idx }">
        <div class="option-row">
          <button class="opt-drag" title="Drag to reorder"><i class="pi pi-bars" /></button>
          <InputText :modelValue="opt.label" placeholder="Display label" class="opt-input"
            @update:modelValue="(v: string | undefined) => updateLabel(idx, v)" />
          <InputText :modelValue="opt.value" placeholder="Value" class="opt-input"
            @update:modelValue="(v: string | undefined) => updateValue(idx, v)" />
          <Button icon="pi pi-times" text rounded size="small" class="opt-remove" @click="removeOption(idx)" />
        </div>
      </template>
    </draggable>

    <div v-if="!modelValue?.length" class="no-opts">No options yet.</div>

    <button class="add-opt-btn" @click="addOption">
      <i class="pi pi-plus" /> Add Option
    </button>
  </div>
</template>

<style scoped>
.options-editor { display:flex; flex-direction:column; gap:.4rem; }
.options-header { display:flex; gap:.5rem; padding:0 .5rem 0 1.5rem; }
.col-label, .col-value { font-size:.7rem; font-weight:600; color:#7a7468; flex:1; text-transform:uppercase; letter-spacing:.04em; }
.options-list { display:flex; flex-direction:column; gap:.35rem; }
.opt-ghost { opacity:.3; }
.option-row { display:flex; align-items:center; gap:.4rem; }
.opt-drag { cursor:grab; background:none; border:none; padding:2px; color:#ccc6ba; font-size:.68rem; flex-shrink:0; border-radius:3px; }
.opt-drag:active { cursor:grabbing; }
.opt-drag:hover { color:#8b7355; }
:deep(.opt-input.p-inputtext) { flex:1; font-size:.78rem; padding:.3rem .5rem; border-color:#ddd9d1; border-radius:5px; }
:deep(.opt-remove.p-button) { color:#ccc6ba; width:24px; height:24px; flex-shrink:0; }
:deep(.opt-remove.p-button:hover) { color:#b05a3a !important; background:#fdf1ec !important; }
.no-opts { font-size:.75rem; color:#ccc6ba; text-align:center; padding:.5rem; }
.add-opt-btn { display:flex; align-items:center; gap:.35rem; font-size:.75rem; font-weight:500; color:#7a7468; background:transparent; border:1px dashed #ddd9d1; border-radius:5px; padding:.4rem .75rem; cursor:pointer; }
.add-opt-btn:hover { border-color:#8b7355; color:#8b7355; background:#faf9f7; }
.add-opt-btn i { font-size:.65rem; }
</style>
