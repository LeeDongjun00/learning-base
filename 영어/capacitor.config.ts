import type {CapacitorConfig} from '@capacitor/cli'

const config:CapacitorConfig={
  appId:'com.civilservant.englishcbt',
  appName:'9급 영어 CBT',
  webDir:'dist',
  plugins:{SystemBars:{insetsHandling:'css',initialViewportFitValueHint:'cover',style:'LIGHT'}}
}

export default config
