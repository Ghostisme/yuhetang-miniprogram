import type { PropsWithChildren } from 'react'
import Taro, { usePageNotFound } from '@tarojs/taro'
import { memberEdition, memberHome } from './utils/client-edition'
import './app.scss'

export default function App({ children }: PropsWithChildren) {
  usePageNotFound(() => {
    if (memberEdition) void Taro.reLaunch({ url: memberHome }).catch(() => Taro.switchTab({ url: memberHome }))
  })
  return children
}
