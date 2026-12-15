import React from 'react'
import { createRoot } from 'react-dom/client'
import Home from './page'
import SignIn from './SignIn'
import './globals.css'
import './hotel.css'
createRoot(document.getElementById('root')).render(
  new URLSearchParams(location.search).has('login') ? <SignIn /> : <Home />,
)
