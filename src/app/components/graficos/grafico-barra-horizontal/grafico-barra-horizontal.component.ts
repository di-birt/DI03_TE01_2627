// *****************************************************************************
// IMPORTS
// *****************************************************************************
import { Component, input, effect, viewChild, ElementRef, OnDestroy } from '@angular/core';
import { IonicModule } from '@ionic/angular';
import { Chart } from 'chart.js';
import { Restaurante } from '../../../interface/restaurante';
import { CHART_PALETTE } from '../utils/chart-colors';
import '../utils/chart-setup';

@Component({
  selector: 'app-grafico-barra-horizontal',
  standalone: true,
  imports: [IonicModule],
  templateUrl: './grafico-barra-horizontal.component.html',
  styleUrls: ['./grafico-barra-horizontal.component.scss']
})
export class GraficoBarraHorizontalComponent implements OnDestroy {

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
  // GRÁFICO — Barras horizontales: restaurantes por tipo de establecimiento
  //
  // TIPO: 'bar' con indexAxis: 'y'
  //   Por defecto las barras son verticales (indexAxis: 'x').
  //   Cambiando a indexAxis: 'y' los ejes se intercambian:
  //     · Eje Y → categorías (tipos de establecimiento), sin escala numérica.
  //     · Eje X → valores numéricos (cantidad de restaurantes).
  //   Las barras horizontales son más legibles cuando las etiquetas
  //   de categoría son largas y no caben en el eje X sin rotarlas.
  //
  // PREPARACIÓN DE DATOS:
  //   Igual que en el gráfico de territorios: Map<tipo, conteo> + ordenación
  //   de mayor a menor para que la barra más larga quede arriba.
  //
  // ESCALAS CON EJES INVERTIDOS respecto a las barras verticales:
  //   · scales.x → ahora es el eje de valores (beginAtZero: true, stepSize: 1)
  //   · scales.y → ahora es el eje de categorías (sin cuadrícula)
  //   En barras verticales era al revés (x = categorías, y = valores).
  //
  // borderRadius: 6 → redondea el extremo derecho de cada barra.
  //   En modo horizontal, borderSkipped no es necesario porque el redondeo
  //   solo afecta al extremo libre (el opuesto a la base).
  // *************************************************************************
  private render(data: Restaurante[], canvas: HTMLCanvasElement) {
    this.chart?.destroy();

    const counts = new Map<string, number>();
    data.forEach(r => {
      const tipo = r.restorationType?.trim() || 'Desconocido';
      counts.set(tipo, (counts.get(tipo) ?? 0) + 1);
    });

    const sorted = [...counts.entries()].sort((a, b) => b[1] - a[1]);

    this.chart = new Chart(canvas, {
      type: 'bar',
      data: {
        labels: sorted.map(([k]) => k),
        datasets: [{
          label: 'Restaurantes',
          data: sorted.map(([, v]) => v),
          backgroundColor: sorted.map((_, i) => CHART_PALETTE[i % CHART_PALETTE.length] + 'bb'),
          borderColor:     sorted.map((_, i) => CHART_PALETTE[i % CHART_PALETTE.length]),
          borderWidth: 2,
          borderRadius: 6,
        }]
      },
      options: {
        indexAxis: 'y',
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          title: {
            display: true,
            text: 'Restaurantes por tipo de establecimiento',
            font: { size: 15, weight: 'bold' },
            color: '#333',
            padding: { bottom: 14 }
          },
          tooltip: {
            callbacks: {
              label: ctx => ` ${ctx.parsed.x} restaurantes`
            }
          }
        },
        scales: {
          x: {
            beginAtZero: true,
            ticks: { stepSize: 1, color: '#555' },
            grid: { color: 'rgba(0,0,0,0.06)' }
          },
          y: {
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
