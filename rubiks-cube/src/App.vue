<script setup>
import { ref } from 'vue'
import RubiksCube from './components/RubiksCube.vue'

const cubeRef = ref(null)
const moveCount = ref(0)

function onScramble() {
  cubeRef.value?.scramble()
}

function onReset() {
  cubeRef.value?.resetCube()
}
</script>

<template>
  <RubiksCube ref="cubeRef" @update:moveCount="moveCount = $event" />
  <div class="ui">
    <button class="btn" @click="onScramble">打乱</button>
    <button class="btn" @click="onReset">重置</button>
  </div>
  <div class="moves">步数: {{ moveCount }}</div>
  <div class="info">
    魔方上拖拽 → 旋转层 &nbsp;|&nbsp; 空白处拖拽 → 旋转视角 &nbsp;|&nbsp; Shift+拖拽 → 平移 &nbsp;|&nbsp; 滚轮缩放<br>
    键盘: Q W E 横向 &nbsp;|&nbsp; A S D 纵向 &nbsp;|&nbsp; R F 整体旋转 &nbsp;(Shift 反向)
  </div>
</template>

<style>
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

body {
  overflow: hidden;
  background: #fba44a;
  font-family: 'Segoe UI', system-ui, sans-serif;
  user-select: none;
  touch-action: none;
}

.ui {
  position: absolute;
  top: 20px;
  left: 20px;
  display: flex;
  gap: 10px;
  z-index: 10;
}

.btn {
  padding: 10px 24px;
  border: 2px solid rgba(0, 0, 0, 0.15);
  border-radius: 8px;
  cursor: pointer;
  font-size: 16px;
  font-weight: 600;
  background: rgba(255, 255, 255, 0.9);
  color: #c45a00;
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  transition: all 0.2s;
}

.btn:hover {
  background: #fff;
  border-color: rgba(0, 0, 0, 0.25);
}

.btn:active {
  transform: scale(0.95);
}

.moves {
  position: absolute;
  top: 80px;
  left: 20px;
  color: rgba(255, 255, 255, 0.95);
  font-size: 17px;
  font-weight: 500;
  text-shadow: 0 1px 3px rgba(0, 0, 0, 0.2);
  z-index: 10;
}

.info {
  position: absolute;
  bottom: 20px;
  left: 50%;
  transform: translateX(-50%);
  color: rgba(255, 255, 255, 0.85);
  font-size: 14px;
  text-align: center;
  line-height: 1.8;
  max-width: 90vw;
  text-shadow: 0 1px 3px rgba(0, 0, 0, 0.15);
  z-index: 10;
}
</style>
