import type {CapacitorConfig} from '@capacitor/cli'

const config:CapacitorConfig={
  appId:'com.civilservant.koreancbt',
  appName:'9급 국어 CBT',
  webDir:'dist',
  plugins:{SystemBars:{insetsHandling:'css',initialViewportFitValueHint:'cover',style:'LIGHT'}}
}

export default config
