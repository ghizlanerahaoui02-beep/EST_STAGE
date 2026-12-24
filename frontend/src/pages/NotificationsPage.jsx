import { useCallback, useEffect, useState } from 'react'
import {
  getNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '../services/notificationsService.js'

function formatDateTime(value) {
  if (!value) return '-'
  const date = new Date(String(value).replace(' ', 'T'))
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleString('fr-FR')
}

function typeBadge(type) {
  if (type === 'succes') return { cls: 'badge badge-success', label: 'Acceptée' }
  if (type === 'refus') return { cls: 'badge badge-danger', label: 'Refusée' }
  return { cls: 'badge badge-muted', label: 'Information' }
}

function NotificationsPage() {
  const [items, setItems] = useState([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [busyId, setBusyId] = useState(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const result = await getNotifications()
      setItems(Array.isArray(result?.data) ? result.data : [])
      setUnreadCount(Number(result?.unread_count || 0))
    } catch (err) {
      setError(err.message || 'Impossible de charger les notifications.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  async function handleMarkRead(id) {
    setBusyId(id)
    setError('')
    try {
      await markNotificationRead(id)
      setItems((prev) => prev.map((n) => (n.id === id ? { ...n, lu: true } : n)))
      setUnreadCount((prev) => Math.max(0, prev - 1))
    } catch (err) {
      setError(err.message || 'Impossible de marquer la notification comme lue.')
    } finally {
      setBusyId(null)
    }
  }

  async function handleMarkAll() {
    setBusyId('all')
    setError('')
    try {
      await markAllNotificationsRead()
      setItems((prev) => prev.map((n) => ({ ...n, lu: true })))
      setUnreadCount(0)
    } catch (err) {
      setError(err.message || 'Impossible de tout marquer comme lu.')
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Notifications</h2>
          <p>Suivez les décisions des entreprises concernant vos candidatures.</p>
        </div>
        <div className="table-actions">
          {unreadCount > 0 ? (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={handleMarkAll}
              disabled={busyId === 'all'}
            >
              Tout marquer comme lu ({unreadCount})
            </button>
          ) : null}
          <button type="button" className="btn btn-outline" onClick={load} disabled={loading}>
            {loading ? 'Actualisation...' : 'Actualiser'}
          </button>
        </div>
      </div>

      {error ? <div className="status-banner status-error">{error}</div> : null}

      <section className="panel">
        <div className="panel-header">
          <div>
            <h3>Historique</h3>
            <p>{unreadCount > 0 ? `${unreadCount} non lue(s).` : 'Toutes les notifications sont lues.'}</p>
          </div>
        </div>

        {loading ? (
          <div className="loading-block">Chargement des notifications...</div>
        ) : items.length === 0 ? (
          <div className="empty-state">Aucune notification pour le moment.</div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Type</th>
                  <th>Message</th>
                  <th>Date</th>
                  <th>État</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {items.map((n) => {
                  const badge = typeBadge(n.type)
                  return (
                    <tr key={n.id} style={n.lu ? undefined : { background: '#fcf8f7' }}>
                      <td><span className={badge.cls}>{badge.label}</span></td>
                      <td>
                        <strong>{n.titre}</strong>
                        <div className="inline-note" style={{ marginTop: 2 }}>{n.message}</div>
                      </td>
                      <td>{formatDateTime(n.created_at)}</td>
                      <td>
                        <span className={n.lu ? 'badge badge-muted' : 'badge badge-warning'}>
                          {n.lu ? 'Lue' : 'Non lue'}
                        </span>
                      </td>
                      <td>
                        {!n.lu ? (
                          <button
                            type="button"
                            className="btn btn-sm btn-secondary"
                            onClick={() => handleMarkRead(n.id)}
                            disabled={busyId === n.id}
                          >
                            {busyId === n.id ? '...' : 'Marquer lue'}
                          </button>
                        ) : (
                          <span className="inline-note" style={{ marginTop: 0 }}>-</span>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}

export default NotificationsPage
