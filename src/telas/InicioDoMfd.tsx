import './telas.css'

/** Bancos listados na página de inicialização (guia Garmin 190-00728-04, p. 26). Sem versão nem validade. */
const BANCOS = [
  'Checklist File',
  'Land',
  'SafeTaxi',
  'Terrain',
  'Airport Terrain',
  'Obstacle',
  'Navigation',
  'Airport Directory',
  'FliteCharts/ChartView',
]

/** MFD ligando: tela acende, testa e mostra a página de inicialização. ENT ou a última tecla segue. */
export function InicioDoMfd() {
  return (
    <div className="inicio-do-mfd" data-testid="inicio-do-mfd" role="status">
      <div className="capa-do-mfd">
        <svg viewBox="0 0 300 120" aria-hidden="true">
          <path d="M8 74 C40 52 90 46 150 48 L196 20 H212 L202 50 L262 44 L282 18 H294 L288 52 C270 66 200 78 120 82 C70 86 20 86 8 74 Z" />
        </svg>
        <strong>PRODIGY</strong>
        <span>FLIGHT DECK 100</span>
        <em>GARMIN</em>
      </div>
      <div className="bancos-do-mfd">
        <b>G1000</b>
        <span>Embraer Phenom 100</span>
        <h4>DATABASE</h4>
        <ul>
          {BANCOS.map((banco, i) => (
            <li key={banco} style={{ animationDelay: `${1600 + i * 330}ms` }}>
              {banco}
            </li>
          ))}
        </ul>
        <p>Press “ENT” or rightmost softkey to continue</p>
      </div>
    </div>
  )
}
