import React from 'react'
import ReactDOM from 'react-dom/client'
import {BrowserRouter,HashRouter} from 'react-router-dom'
import {Capacitor} from '@capacitor/core'
import App from './App'
import './styles.css'

if(import.meta.env.MODE==='tablet'||import.meta.env.MODE==='web')document.documentElement.classList.add('tablet-build')
if(import.meta.env.MODE==='web')document.documentElement.classList.add('web-build')

const Router=Capacitor.isNativePlatform()||import.meta.env.MODE==='web'?HashRouter:BrowserRouter
ReactDOM.createRoot(document.getElementById('root')!).render(<React.StrictMode><Router><App/></Router></React.StrictMode>)
