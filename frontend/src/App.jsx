import { useEffect, useState } from 'react'
import './App.css'

const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:5125'
).replace(/\/+$/, '')

const filters = [
  { label: 'All cars', value: 'all' },
  { label: 'Available', value: 'available' },
  { label: 'Sold', value: 'sold' },
]

function getErrorMessage(response) {
  return `The request failed (${response.status} ${response.statusText}).`
}

function App() {
  const [filter, setFilter] = useState('all')
  const [initial, setInitial] = useState('')
  const [listState, setListState] = useState({ key: '', cars: [], error: '', loading: true })
  const [updatingId, setUpdatingId] = useState(null)
  const [updateError, setUpdateError] = useState('')
  const [reloadToken, setReloadToken] = useState(0)

  // Count Unicode code points, not UTF-16 code units, and don't accept marks,
  // whitespace, or multiple characters as a single letter.
  const validInitial = initial === '' ||
    (Array.from(initial).length === 1 && /^\p{L}$/u.test(initial))
  const filterPath = initial && validInitial
    ? `/starts-with/${encodeURIComponent(initial)}`
    : initial || filter === 'all' ? '' : `/${filter}`
  const requestKey = `${filterPath}?reload=${reloadToken}`
  const loading = validInitial && (listState.key !== requestKey || listState.loading)
  const loadError = validInitial && listState.key === requestKey ? listState.error : ''
  const cars = validInitial && listState.key === requestKey
    ? initial && filter !== 'all'
      ? listState.cars.filter((car) => car.status === (filter === 'sold' ? 'Sold' : 'Available'))
      : listState.cars
    : []

  useEffect(() => {
    if (!validInitial) return

    const controller = new AbortController()

    async function loadCars() {
      setListState({ key: requestKey, cars: [], error: '', loading: true })

      try {
        const response = await fetch(`${API_BASE_URL}/api/cars${filterPath}`, {
          signal: controller.signal,
        })

        if (!response.ok) {
          throw new Error(getErrorMessage(response))
        }

        const result = await response.json()
        if (!Array.isArray(result)) {
          throw new Error('The API returned an unexpected car list.')
        }

        if (!controller.signal.aborted) {
          setListState({ key: requestKey, cars: result, error: '', loading: false })
        }
      } catch (requestError) {
        if (!controller.signal.aborted) {
          setListState({
            key: requestKey,
            cars: [],
            error: requestError instanceof Error
              ? requestError.message
              : 'Unable to load cars.',
            loading: false,
          })
        }
      }
    }

    loadCars()
    return () => controller.abort()
  }, [filterPath, requestKey, validInitial])

  async function changeStatus(car) {
    const nextStatus = car.status === 'Sold' ? 'available' : 'sold'
    setUpdatingId(car.id)
    setUpdateError('')

    try {
      const response = await fetch(
        `${API_BASE_URL}/api/cars/${car.id}/${nextStatus}`,
        { method: 'PUT' },
      )

      if (!response.ok) {
        throw new Error(getErrorMessage(response))
      }

      setReloadToken((token) => token + 1)
    } catch (requestError) {
      setUpdateError(
        requestError instanceof Error
          ? requestError.message
          : 'Unable to update this car.',
      )
    } finally {
      setUpdatingId(null)
    }
  }

  return (
    <main className="page-shell">
      <header className="topbar">
        <a className="brand" href="/" aria-label="Motorpool home">
          <span className="brand-mark" aria-hidden="true">
            <svg viewBox="0 0 32 32" fill="none">
              <path
                d="M5 18.5h22l-2.2-6.2a2 2 0 0 0-1.9-1.3H9.1a2 2 0 0 0-1.9 1.3L5 18.5Z"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinejoin="round"
              />
              <path
                d="M4.5 18.5v5h23v-5M9 23.5v2m14-2v2M8 18.5h2m12 0h2"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </svg>
          </span>
          <span>motorpool</span>
        </a>
        <span className="topbar-label">Inventory management</span>
      </header>

      <section className="inventory">
        <div className="page-heading">
          <div>
            <p className="eyebrow">YOUR DEALERSHIP</p>
            <h1>Car inventory</h1>
            <p className="page-description">
              Manage your vehicles and keep your listings up to date.
            </p>
          </div>
          <button
            className="refresh-button"
            type="button"
            onClick={() => setReloadToken((token) => token + 1)}
            disabled={loading}
          >
            <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
              <path
                d="M16.2 8A6.5 6.5 0 0 0 4.7 5.5L3 7.2m0 0V3.8m0 3.4h3.4M3.8 12A6.5 6.5 0 0 0 15.3 14.5l1.7-1.7m0 0v3.4m0-3.4h-3.4"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            Refresh
          </button>
        </div>

        <section className="inventory-panel" aria-label="Car inventory">
          <div className="panel-toolbar">
            <div className="filter-tabs" role="group" aria-label="Filter cars">
              {filters.map((item) => (
                <button
                  aria-pressed={filter === item.value}
                  className={`filter-tab${filter === item.value ? ' is-active' : ''}`}
                  key={item.value}
                  onClick={() => setFilter(item.value)}
                  type="button"
                >
                  {item.label}
                </button>
              ))}
            </div>
            <p className="result-count" aria-live="polite">
              {!validInitial
                ? 'Invalid initial'
                : loadError
                  ? 'Inventory unavailable'
                  : loading
                    ? 'Loading inventory...'
                    : `${cars.length} ${cars.length === 1 ? 'vehicle' : 'vehicles'}`}
            </p>
          </div>

          <div className="initial-filter">
            <label htmlFor="make-initial">Make starts with</label>
            <div className="initial-filter-controls">
              <input
                id="make-initial"
                type="text"
                value={initial}
                onChange={(event) => setInitial(event.target.value)}
                aria-invalid={!validInitial}
                aria-describedby="initial-help"
                autoComplete="off"
              />
              <button type="button" onClick={() => setInitial('')} disabled={!initial}>
                Clear
              </button>
            </div>
            <p id="initial-help" className={!validInitial ? 'validation-error' : ''} aria-live="polite">
              {validInitial
                ? 'Enter one letter to filter by make, or leave empty for all makes.'
                : 'Enter a single Unicode letter, or clear the filter.'}
            </p>
          </div>

          {updateError && (
            <div className="error-message" role="alert">
              <div>
                <strong>Could not update the car.</strong>
                <span>{updateError}</span>
              </div>
              <button type="button" onClick={() => setUpdateError('')}>Dismiss</button>
            </div>
          )}

          {loadError && (
            <div className="error-message" role="alert">
              <div>
                <strong>There was a problem with your inventory.</strong>
                <span>{loadError}</span>
              </div>
              <button
                type="button"
                onClick={() => setReloadToken((token) => token + 1)}
              >
                Try again
              </button>
            </div>
          )}

          {loading && (
            <div className="loading-state" role="status">
              <span className="spinner" aria-hidden="true" />
              <span>Loading cars...</span>
            </div>
          )}

          {validInitial && !loading && !loadError && cars.length === 0 && (
            <div className="empty-state">
              <span className="empty-state-icon" aria-hidden="true">
                —
              </span>
              <h2>No cars in this view</h2>
              <p>Try another filter to see more of your inventory.</p>
            </div>
          )}

          {validInitial && !loading && !loadError && cars.length > 0 && (
            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    <th scope="col">Vehicle</th>
                    <th scope="col">Year</th>
                    <th scope="col">Price</th>
                    <th scope="col">Status</th>
                    <th scope="col">
                      <span className="visually-hidden">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {cars.map((car) => (
                    <tr key={car.id}>
                      <td>
                        <div className="vehicle-cell">
                          <span className="vehicle-icon" aria-hidden="true">
                            <svg viewBox="0 0 32 32" fill="none">
                              <path
                                d="M5 18.5h22l-2.2-6.2a2 2 0 0 0-1.9-1.3H9.1a2 2 0 0 0-1.9 1.3L5 18.5Z"
                                stroke="currentColor"
                                strokeWidth="1.7"
                                strokeLinejoin="round"
                              />
                              <path
                                d="M4.5 18.5v5h23v-5M9 23.5v2m14-2v2"
                                stroke="currentColor"
                                strokeWidth="1.7"
                                strokeLinecap="round"
                              />
                            </svg>
                          </span>
                          <span>
                            <strong>
                              {car.make} {car.model}
                            </strong>
                            <span className="vehicle-id">
                              Stock #{String(car.id).padStart(4, '0')}
                            </span>
                          </span>
                        </div>
                      </td>
                      <td className="muted-cell">{car.year}</td>
                      <td className="price-cell">
                        {new Intl.NumberFormat('en-US', {
                          style: 'currency',
                          currency: 'USD',
                          maximumFractionDigits: 0,
                        }).format(car.price)}
                      </td>
                      <td>
                        <span
                          className={`status-badge ${car.status === 'Sold' ? 'status-sold' : 'status-available'}`}
                        >
                          <span className="status-dot" aria-hidden="true" />
                          {car.status}
                        </span>
                      </td>
                      <td className="action-cell">
                        <button
                          className={`status-action ${car.status === 'Sold' ? 'status-action-available' : ''}`}
                          disabled={updatingId !== null}
                          onClick={() => changeStatus(car)}
                          type="button"
                        >
                          {updatingId === car.id
                            ? 'Saving...'
                            : car.status === 'Sold'
                              ? 'Mark available'
                              : 'Mark sold'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <p className="footnote">
          Changes to vehicle status are saved to your inventory immediately.
        </p>
      </section>
    </main>
  )
}

export default App
