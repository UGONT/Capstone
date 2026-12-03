// src/store.jsx
import { createContext, useContext, useEffect, useState } from 'react'
import { fetchComics, fetchEtiquetas,fetchMe, loginApi, logoutApi, crearComic, 
        fetchComicDetalle, actualizarMiPerfilApi, crearDonacion, fetchMisDonaciones, eliminarComicApi } from './api'
import { colorDe } from './data'

const Ctx = createContext()
export const useStore = () => useContext(Ctx)

const ESTADO_LABEL = {
  en_campana: 'En campaña',
  publicado: 'Publicado',
  borrador: 'Borrador',
  cancelado: 'Cancelado',
}



function normalizar(c) {
  return {
    id: c.id,
    titulo: c.titulo,
    autor: c.autor || 'Anónimo',
    autores: c.autores || [],
    generos: c.generos || [],
    etiquetas: c.etiquetas || [],
    descripcion: c.descripcion || '',
    img: c.img || '',
    bg: colorDe(c.titulo),
    recaudado: c.recaudado || 0,
    meta: c.meta || 0,
    apoyos: c.apoyos ?? 0,
    dias: c.dias_restantes ?? null,   
    capitulos: (c.capitulos ?? []).map((k) => ({
      id: k.id,
      n: k.numero,
      titulo: k.titulo,
      contenido: k.contenido,
      fecha: k.fecha_publicacion ? k.fecha_publicacion.slice(0, 10) : null,
      es_gratis: k.es_gratis,
      paginas_count: k.paginas_count ?? 0,
    })),
    recompensas: (c.recompensas ?? []).map((r) => ({
      id: r.id,
      titulo: r.titulo,
      descripcion: r.descripcion,
      monto_minimo: r.monto_minimo,
      stock: r.stock,
      orden: r.orden,
    })),
    avance: c.avance ?? [],
    formato: c.formato || 'Digital',
    estado: ESTADO_LABEL[c.estado] || c.estado,

    estado_raw: c.estado,   
    crowdfundingActivo: c.crowdfunding_activo ?? false,  
    numeroPaginas: c.numero_paginas ?? 0,       
             
    valoracion: Number(c.valoracion_promedio) || 0,
    totalValoraciones: c.total_valoraciones || 0,
    creador: c.creador || null,

    paginasAvance: (c.paginas_avance ?? []).map((p) => ({
      id: p.id,
      img: p.img,
      orden: p.orden,
    })),
  }
}



export function StoreProvider({ children }) {
  const [user, setUser] = useState(null)
  const [cargandoUser, setCargandoUser] = useState(true)
  const [comics, setComics] = useState([])
  const [cargandoComics, setCargandoComics] = useState(true)
  const [error, setError] = useState(null)
  const [misDonaciones, setMisDonaciones] = useState([])
  const [campana, setCampanaState] = useState(null)

  const [etiquetas, setEtiquetas] = useState([])
  const [cargandoEtiquetas, setCargandoEtiquetas] = useState(true)

  const eliminarComic = async (comicId) => {
  await eliminarComicApi(comicId)
    setComics((prev) => prev.filter((c) => c.id !== comicId))
  }
  // Cargar etiquetas
  useEffect(() => {
    fetchEtiquetas()
      .then((data) => {
        setEtiquetas(data)
        setCargandoEtiquetas(false)
      })
      .catch(() => setCargandoEtiquetas(false))
  }, [])

  // Restaurar usuario desde token al cargar
  useEffect(() => {
    fetchMe()
      .then((data) => {
        if (data) setUser(data)
        setCargandoUser(false)
      })
      .catch(() => setCargandoUser(false))
  }, [])

  // Cargar cómics
  useEffect(() => {
    fetchComics()
      .then((data) => {
        const lista = data.map(normalizar)
        setComics(lista)
        const destacado =
        lista.find((c) => c.titulo.includes('La luz del amanecer'))
        if (destacado) {
          setCampanaState({
            id: destacado.id,
            titulo: destacado.titulo,
            descripcion: destacado.descripcion,
            recaudado: destacado.recaudado,
            meta: destacado.meta,
            apoyos: destacado.apoyos,
            dias: destacado.dias ?? 12,
            desde: 12,
            bg: destacado.bg,
            img: destacado.img,
          })
        }
        setCargandoComics(false)
      })
      .catch((err) => {
        console.error('[cargar comics]', err)
        setError(err)
        setCargandoComics(false)
      })
  }, [])

  useEffect(() => {
    if (!user) {
      setMisDonaciones([])
      return
    }
    fetchMisDonaciones()
      .then(setMisDonaciones)
      .catch((err) => console.error('[mis donaciones]', err))
  }, [user])

  // 🔐 Login real
  const login = async (email, password) => {
    const usuario = await loginApi(email, password)
    setUser(usuario)
    return usuario
  }

  // 🔓 Logout real
  const logout = () => {
    logoutApi()
    setUser(null)
  }

  // Actualizar perfil 
  const actualizarPerfil = async (parcial, avatarFile = null) => {
    const perfilActualizado = await actualizarMiPerfilApi(parcial, avatarFile)
    // Fusionamos con el user existente (mantiene id, username, etc.)
    setUser((prev) => ({ ...prev, ...perfilActualizado }))
    return perfilActualizado
  }

  const addComic = async (datos, portadaFile = null) => {
    const nuevoComic = await crearComic(datos, portadaFile)

    // Refrescar la lista completa desde el backend
    const lista = await fetchComics()
    const normalizada = lista.map(normalizar)
    setComics(normalizada)

    return nuevoComic.id   // devolvemos el ID real del backend
  }




  const aporteDe = (comicId) =>
    misDonaciones
      .filter((d) => d.comic === comicId && d.estado_pago === 'completado')
      .reduce((sum, d) => sum + d.monto, 0)

  

  const addCapitulo = (id, titulo) =>
    setComics((p) =>
      p.map((c) =>
        c.id === id
          ? {
              ...c,
              capitulos: [
                ...c.capitulos,
                {
                  n: c.capitulos.length + 1,
                  titulo: `Capítulo ${c.capitulos.length + 1} · ${titulo}`,
                  fecha: new Date().toISOString().slice(0, 10),
                },
              ],
            }
          : c
      )
    )

  const recargarComic = async (comicId) => {
  const detalle = await fetchComicDetalle(comicId)
  const normalizado = normalizar(detalle)
    setComics((prev) => prev.map((c) => (c.id === comicId ? normalizado : c)))
    return normalizado
  }

  const donar = async (comicId, datos) => {
    const donacion = await crearDonacion(comicId, datos)
    setMisDonaciones((prev) => [donacion, ...prev])
    await recargarComic(comicId)
    return donacion
  }


  return (
    <Ctx.Provider
      value={{
        user, cargandoUser,
        comics, cargandoComics, error,
        etiquetas, cargandoEtiquetas,
        misDonaciones,
        campana, 
        login, logout, actualizarPerfil,
        addComic, aporteDe, donar, addCapitulo,
        recargarComic, eliminarComic,
      }}
    >
      {children}
    </Ctx.Provider>
  )
}


