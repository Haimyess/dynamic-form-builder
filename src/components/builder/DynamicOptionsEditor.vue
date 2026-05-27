<script setup lang="ts">
import { ref, watch, computed } from 'vue'
import Select from 'primevue/select'
import Button from 'primevue/button'
import type { DynamicOptionsConfig, FormField, FieldOption } from '../../types/schema'
import OptionsEditor from './OptionsEditor.vue'

const props = defineProps<{
  modelValue?: DynamicOptionsConfig
  parentFields: FormField[]   // fields that can act as trigger (select/radio)
  allFields: FormField[]
}>()

const emit = defineEmits<{
  'update:modelValue': [val: DynamicOptionsConfig | undefined]
}>()

// local working copy
const dependsOn = ref(props.modelValue?.dependsOn ?? '')
const map = ref<Record<string, FieldOption[]>>(
  props.modelValue?.map ? JSON.parse(JSON.stringify(props.modelValue.map)) : {}
)

watch(() => props.modelValue, (val) => {
  dependsOn.value = val?.dependsOn ?? ''
  map.value = val?.map ? JSON.parse(JSON.stringify(val.map)) : {}
}, { immediate: true })

// The parent field object (so we can read its options as trigger values)
const parentField = computed(() =>
  props.parentFields.find((f) => f.id === dependsOn.value) ?? null
)

// All option values defined on the parent field — these become the keys in the map
const triggerValues = computed<FieldOption[]>(() =>
  parentField.value?.options ?? []
)

// Keys currently in the map that don't exist in triggerValues (orphan rows)
const orphanKeys = computed(() =>
  Object.keys(map.value).filter(
    (k) => !triggerValues.value.find((o) => o.value === k)
  )
)

function ensureKey(key: string) {
  if (!map.value[key]) map.value[key] = []
}

function removeKey(key: string) {
  const copy = { ...map.value }
  delete copy[key]
  map.value = copy
}

function updateOptions(key: string, opts: FieldOption[]) {
  map.value = { ...map.value, [key]: opts }
  pushUpdate()
}

function pushUpdate() {
  if (!dependsOn.value) {
    emit('update:modelValue', undefined)
    return
  }
  emit('update:modelValue', {
    dependsOn: dependsOn.value,
    map: { ...map.value },
  })
}

watch([dependsOn, map], pushUpdate, { deep: true })

function onDependsOnChange(newId: string) {
  dependsOn.value = newId
  map.value = {}
}

const parentFieldOptions = computed(() =>
  props.parentFields.map((f) => ({ label: `${f.label} (${f.id})`, value: f.id }))
)

function clearAll() {
  dependsOn.value = ''
  map.value = {}
  emit('update:modelValue', undefined)
}
</script>

<template>
  <div class="dyn-editor">
    <!-- Step 1: pick the parent field -->
    <div class="form-field">
      <label class="dyn-label">Depends on field</label>
      <div class="depends-row">
        <Select
          :modelValue="dependsOn"
          :options="parentFieldOptions"
          optionLabel="label"
          optionValue="value"
          placeholder="Choose a dropdown / radio field"
          class="depends-select"
          @update:modelValue="onDependsOnChange"
        />
        <Button
          v-if="dependsOn"
          icon="pi pi-times"
          text rounded size="small"
          class="clear-dep-btn"
          title="Remove dynamic options"
          @click="clearAll"
        />
      </div>
    </div>

    <!-- Step 2: per-value option maps -->
    <template v-if="dependsOn && parentField">
      <div v-if="triggerValues.length === 0" class="no-trigger-opts">
        The selected field has no options defined yet. Add options to it first.
      </div>

      <div v-else class="map-sections">
        <div
          v-for="trigger in triggerValues"
          :key="trigger.value"
          class="map-block"
        >
          <div class="map-block-header" @click="ensureKey(trigger.value)">
            <span class="trigger-label">When <strong>{{ parentField.label }}</strong> = <em>{{ trigger.label }}</em></span>
            <span class="trigger-count">
              {{ map[trigger.value]?.length ?? 0 }} option{{ (map[trigger.value]?.length ?? 0) !== 1 ? 's' : '' }}
            </span>
          </div>
          <div class="map-block-body">
            <OptionsEditor
              :modelValue="map[trigger.value] ?? []"
              @update:modelValue="(opts) => updateOptions(trigger.value, opts)"
            />
          </div>
        </div>

        <!-- Orphan keys (parent options were deleted) -->
        <div v-for="key in orphanKeys" :key="key" class="map-block orphan">
          <div class="map-block-header">
            <span class="trigger-label orphan-label">⚠ Value <em>{{ key }}</em> no longer exists in parent</span>
            <Button icon="pi pi-trash" text rounded size="small" class="orphan-del" @click="removeKey(key)" />
          </div>
        </div>
      </div>
    </template>

    <div v-else-if="!dependsOn" class="empty-hint">
      Select a parent field above to define value-specific option sets.
    </div>
  </div>
</template>

<style scoped>
.dyn-editor { display: flex; flex-direction: column; gap: 1rem; }

.form-field { display: flex; flex-direction: column; gap: 0.3rem; }
.dyn-label { font-size: 0.78rem; font-weight: 500; color: #3d3b35; }

.depends-row { display: flex; align-items: center; gap: 0.4rem; }
:deep(.depends-select) { flex: 1; font-size: 0.82rem; }

:deep(.clear-dep-btn.p-button) { color: #ccc6ba; width: 28px; height: 28px; flex-shrink: 0; }
:deep(.clear-dep-btn.p-button:hover) { color: #b05a3a !important; background: #fdf1ec !important; }

.no-trigger-opts {
  font-size: 0.78rem; color: #b05a3a; background: #fdf1ec;
  padding: 0.6rem 0.75rem; border-radius: 6px;
}

.map-sections { display: flex; flex-direction: column; gap: 0.75rem; }

.map-block {
  border: 1px solid #ece9e2;
  border-radius: 7px;
  overflow: hidden;
}
.map-block.orphan { border-color: #f0d9cf; }

.map-block-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0.45rem 0.75rem;
  background: #faf9f7;
  cursor: default;
  gap: 0.5rem;
}

.trigger-label {
  font-size: 0.78rem;
  color: #3d3b35;
}
.trigger-label strong { color: #2c2a25; font-weight: 600; }
.trigger-label em { font-style: normal; color: #8b7355; font-weight: 500; }

.orphan-label { color: #b05a3a; }

.trigger-count {
  font-size: 0.7rem;
  color: #999891;
  white-space: nowrap;
  flex-shrink: 0;
}

:deep(.orphan-del.p-button) { color: #b05a3a; width: 24px; height: 24px; }

.map-block-body {
  padding: 0.65rem 0.75rem;
  background: #fff;
}

.empty-hint {
  font-size: 0.78rem;
  color: #ccc6ba;
  text-align: center;
  padding: 1rem;
  background: #faf9f7;
  border-radius: 6px;
  border: 1px dashed #ece9e2;
}
</style>
