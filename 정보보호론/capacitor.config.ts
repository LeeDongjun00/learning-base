import type {CapacitorConfig} from '@capacitor/cli'

const config:CapacitorConfig={
  appId:'com.civilservant.informationsecuritycbt',
  appName:'9급 전산직 정보보호론 CBT',
  webDir:'dist',
  plugins:{SystemBars:{insetsHandling:'css',initialViewportFitValueHint:'cover',style:'LIGHT'}}
}

export default config
