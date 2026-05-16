<template>
  <div ref="container" class="cube-container"></div>
</template>

<script setup>
import { ref, watch, onMounted, onBeforeUnmount } from 'vue'
import { useRubiksCube } from '../composables/useRubiksCube'

const emit = defineEmits(['update:moveCount'])

const container = ref(null)
const { moveCount, init, dispose, scramble, resetCube } = useRubiksCube()

watch(moveCount, (val) => {
  emit('update:moveCount', val)
})

defineExpose({ scramble, resetCube })

onMounted(() => {
  init(container.value)
})

onBeforeUnmount(() => {
  dispose(container.value)
})
</script>

<style scoped>
.cube-container {
  position: fixed;
  top: 0;
  left: 0;
  width: 100vw;
  height: 100vh;
  z-index: 0;
}
</style>
