// *****************************************************************************
// IMPORTS
// *****************************************************************************
import { Component, input, effect, viewChild, ElementRef, OnDestroy } from '@angular/core';
import { IonicModule } from '@ionic/angular';
import { Chart } from 'chart.js';
import { Restaurante } from '../../../interface/restaurante';
import '../utils/chart-setup';

@Component({
  selector: 'app-grafico-linea',
  standalone: true,
  imports: [IonicModule],
  templateUrl: './grafico-linea.component.html',
  styleUrls: ['./grafico-linea.component.scss']
})
export class GraficoLineaComponent implements OnDestroy {

  restaurantes = input<Restaurante[]>([]);

  private canvas = viewChild<ElementRef<HTMLCanvasElement>>('canvas');

  private chart?: Chart;

  constructor() {
    effect(() => {
      const data = this.restaurantes();
      const c = this.canvas();
      if (!c) return;

      this.render(data, c.nativeElement);
    });
  }

  // *************************************************************************
  // GRÁFICO — Línea: distinciones gastronómicas por territorio
  //
  // TIPO: 'line' (líneas que unen los puntos de datos de cada serie)
  //
  // PREPARACIÓN DE DATOS:
  //   Recorremos el array y acumulamos en un Map<territorio, {michelin, repsol}>
  //   el total de estrellas Michelin y soles Repsol de cada territorio.
  //   Después filtramos los territorios sin ninguna distinción para no
  //   mostrar entradas vacías, y ordenamos alfabéticamente para que las
  //   etiquetas del eje X sean consistentes entre filtrados.
  //
  // DOS DATASETS (dos líneas):
  //   · dataset[0] → estrellas Michelin  (rojo #eb445a)
  //   · dataset[1] → soles Repsol        (amarillo #ffc409)
  //
  // fill: true → rellena el área bajo la línea con el mismo color al 13%
  //   de opacidad (sufijo '22' en hex), dando profundidad visual sin tapar
  //   la segunda línea.
  //
  // tension: 0.4 → suaviza la línea con curvas Bézier cúbicas.
  //   0 = línea recta entre puntos; 1 = curva muy pronunciada.
  //
  // pointRadius / pointHoverRadius: tamaño del círculo en cada punto de dato.
  //   Al pasar el ratón el radio aumenta para mejorar la interactividad.
  //
  // LEYENDA (display: true):
  //   Con dos series es imprescindible mostrar la leyenda para distinguirlas.
  //   usePointStyle: true dibuja el marcador con la misma forma que los puntos
  //   de la línea en lugar de un rectángulo.
  // *************************************************************************
  private render(data: Restaurante[], canvas: HTMLCanvasElement) {
    this.chart?.destroy();

    const mapa = new Map<string, { michelin: number; repsol: number }>();
    data.forEach(r => {
      const t = r.territory?.trim() || 'Desconocido';
      const e = mapa.get(t) ?? { michelin: 0, repsol: 0 };
      e.michelin += Number(r.michelinStar) || 0;
      e.repsol   += Number(r.repsolSun)   || 0;
      mapa.set(t, e);
    });

    // Solo territorios con al menos una distinción
    const entries = [...mapa.entries()]
      .filter(([, v]) => v.michelin > 0 || v.repsol > 0)
      .sort((a, b) => a[0].localeCompare(b[0]));

    const labels   = entries.map(([k]) => k);
    const michelin = entries.map(([, v]) => v.michelin);
    const repsol   = entries.map(([, v]) => v.repsol);

    this.chart = new Chart(canvas, {
      type: 'line',
      data: {
        labels,
        datasets: [
          {
            label: '⭐ Estrellas Michelin',
            data: michelin,
            borderColor: '#eb445a',
            backgroundColor: '#eb445a22',
            fill: true,
            tension: 0.4,
            pointRadius: 5,
            pointHoverRadius: 7,
          },
          {
            label: '☀️ Soles Repsol',
            data: repsol,
            borderColor: '#ffc409',
            backgroundColor: '#ffc40922',
            fill: true,
            tension: 0.4,
            pointRadius: 5,
            pointHoverRadius: 7,
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: true, position: 'top', labels: { color: '#333', usePointStyle: true } },
          title: {
            display: true,
            text: 'Distinciones gastronómicas por territorio',
            font: { size: 15, weight: 'bold' },
            color: '#333',
            padding: { bottom: 14 }
          },
          tooltip: {
            callbacks: {
              label: ctx => ` ${ctx.dataset.label}: ${ctx.parsed.y}`
            }
          }
        },
        scales: {
          y: {
            beginAtZero: true,
            ticks: { stepSize: 1, color: '#555' },
            grid: { color: 'rgba(0,0,0,0.06)' }
          },
          x: {
            ticks: { color: '#555' },
            grid: { display: false }
          }
        }
      }
    });
  }

  // *************************************************************************
  // ngOnDestroy — imprescindible destruir la instancia de Chart para liberar
  // el canvas, eliminar los event listeners internos y evitar memory leaks.
  // *************************************************************************
  ngOnDestroy() {
    this.chart?.destroy();
  }
}
