import { useEffect, useState } from 'react'
import { BrowserRouter, Outlet, Route, Routes, useLocation, useOutletContext } from 'react-router-dom'
import { StoreProvider } from './store'
import { Navbar, Hero, Campana, Catalogo, Creadores, Footer, ChatIA } from './components'
import { Explorar, Detalle, Publicar, Login, Perfil, PanelCreador, PanelComic, VerCapitulo, PerfilPublico    } from './pages'

function Layout() {
  const [chat, setChat] = useState(false)
  const [menuMovil, setMenuMovil] = useState(false)
  const { pathname } = useLocation()
  useEffect(() => { window.scrollTo(0, 0) }, [pathname])
  return (
    <>
      <Navbar menuAbierto={menuMovil} setMenuAbierto={setMenuMovil} />
      <main><Outlet context={{ abrirIA: () => setChat(true) }} /></main>
      <Footer />
      <ChatIA abierto={chat} setAbierto={setChat} oculto={menuMovil} />
    </>
  )
}

function Home() {
  const { abrirIA } = useOutletContext()
  return (<><Hero abrirIA={abrirIA} /><Campana /><Catalogo /><Creadores /></>)
}

export default function App() {
  return (
    <StoreProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<Home />} />
            <Route path="explorar" element={<Explorar modo="personalizado" />} />
            <Route path="comic/:id" element={<Detalle />} />
            <Route path="creadores" element={<PanelCreador />} /> 
            <Route path="creadores/comic/:id" element={<PanelComic />} />
            <Route path="publicar" element={<Publicar />} />
            <Route path="login" element={<Login />} />
            <Route path="perfil" element={<Perfil />} />
            <Route path="comic/:id/capitulo/:capId" element={<VerCapitulo />} />
            <Route path="usuario/:username" element={<PerfilPublico />} />
            <Route path="campanas" element={<Explorar modo="todos" />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </StoreProvider>
  )
}
