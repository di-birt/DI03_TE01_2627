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
  selector: 'app-grafico-barra-vertical',
  standalone: true,
  imports: [IonicModule],
  templateUrl: './grafico-barra-vertical.component.html',
  styleUrls: ['./grafico-barra-vertical.component.scss']
})
export class GraficoBarraVerticalComponent implements OnDestroy {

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
  // GRÁFICO — Barras verticales: restaurantes por territorio
  //
  // TIPO: 'bar' (barras verticales por defecto)
  //
  // PREPARACIÓN DE DATOS:
  //   Usamos un Map<territorio, conteo> para agrupar y contar en una sola
  //   pasada por el array. Después convertimos el Map en un array de pares
  //   [territorio, cantidad] y lo ordenamos de mayor a menor.
  //
  // COLORES:
  //   El sufijo 'bb' en hex es el canal alpha (bb hex = ~73% opacidad),
  //   lo que da el efecto de relleno semitransparente con borde sólido.
  // *************************************************************************
  private render(data: Restaurante[], canvas: HTMLCanvasElement) {
    this.chart?.destroy();

    const counts = new Map<string, number>();
    data.forEach(r => {
      const t = r.territory?.trim() || 'Desconocido';
      counts.set(t, (counts.get(t) ?? 0) + 1);
    });

    const sorted = [...counts.entries()].sort((a, b) => b[1] - a[1]);

    this.chart = new Chart(canvas, {
      type: 'bar',
      data: {
        // labels: etiquetas del eje X (nombres de los territorios)
        labels: sorted.map(([k]) => k),
        datasets: [{
          label: 'Restaurantes',
          // data: array de valores numéricos, uno por cada label
          data: sorted.map(([, v]) => v),
          backgroundColor: sorted.map((_, i) => CHART_PALETTE[i % CHART_PALETTE.length] + 'bb'),
          borderColor:     sorted.map((_, i) => CHART_PALETTE[i % CHART_PALETTE.length]),
          borderWidth: 2,
          // borderRadius: redondea las esquinas superiores de cada barra
          borderRadius: 8,
          // borderSkipped: false → redondea TODAS las esquinas, no solo la superior
          borderSkipped: false,
        }]
      },
      options: {
        // responsive: true → la gráfica se redimensiona al cambiar el contenedor
        responsive: true,
        // maintainAspectRatio: false → permite controlar la altura desde CSS
        maintainAspectRatio: false,
        plugins: {
          // Ocultamos la leyenda porque el título y el eje X ya identifican los datos
          legend: { display: false },
          title: {
            display: true,
            text: 'Restaurantes por territorio',
            font: { size: 15, weight: 'bold' },
            color: '#333',
            padding: { bottom: 14 }
          },
          tooltip: {
            callbacks: {
              // Sobreescribimos el texto del tooltip para personalizar el mensaje
              label: ctx => ` ${ctx.parsed.y} restaurantes`
            }
          }
        },
        scales: {
          y: {
            // beginAtZero: true → el eje Y empieza en 0, evita gráficas engañosas
            beginAtZero: true,
            ticks: { stepSize: 1, color: '#555' },
            grid: { color: 'rgba(0,0,0,0.06)' }
          },
          x: {
            ticks: { color: '#555' },
            // Ocultamos las líneas verticales de la cuadrícula en el eje X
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
