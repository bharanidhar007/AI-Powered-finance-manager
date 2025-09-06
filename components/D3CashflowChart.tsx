import React, { useRef, useEffect } from 'react';
import * as d3 from 'd3';

type Point = { month: string; value: number };

export default function D3CashflowChart({ data }: { data: Point[] }) {
  const ref = useRef<SVGSVGElement | null>(null);

  useEffect(() => {
    if (!data || data.length === 0) return;
    const margin = { top: 20, right: 30, bottom: 60, left: 60 };
    const width = 860 - margin.left - margin.right;
    const height = 360 - margin.top - margin.bottom;

    d3.select(ref.current).selectAll('*').remove();

    const svg = d3.select(ref.current)
      .attr('viewBox', `0 0 ${width + margin.left + margin.right} ${height + margin.top + margin.bottom}`)
      .style('width', '100%').style('height','auto');

    const g = svg.append('g').attr('transform', `translate(${margin.left},${margin.top})`);

    const parseMonth = d3.utcParse('%Y-%m');
    const x = d3.scaleUtc()
      .domain(d3.extent(data, d => parseMonth(d.month) as Date) as [Date, Date])
      .range([0, width]);

    const y = d3.scaleLinear()
      .domain([d3.min(data, d => d.value)! * 1.2, d3.max(data, d => d.value)! * 1.2])
      .nice()
      .range([height, 0]);

    const xAxis = d3.axisBottom(x).ticks(d3.timeMonth.every(1)).tickFormat(d3.utcFormat('%b %y'));
    const yAxis = d3.axisLeft(y).ticks(6).tickFormat(d3.format('~s'));

    g.append('g').attr('transform', `translate(0,${height})`).call(xAxis).selectAll('text').attr('transform','rotate(-40)').style('text-anchor','end');
    g.append('g').call(yAxis);

    const area = d3.area<Point>()
      .x(d => x(parseMonth(d.month) as Date)!)
      .y0(height)
      .y1(d => y(d.value))
      .curve(d3.curveMonotoneX);

    g.append('path')
      .datum(data)
      .attr('fill-opacity', 0.2)
      .attr('d', area as any)
      .attr('fill', 'steelblue');

    const line = d3.line<Point>()
      .x(d => x(parseMonth(d.month) as Date)!)
      .y(d => y(d.value))
      .curve(d3.curveMonotoneX);

    g.append('path')
      .datum(data)
      .attr('fill', 'none')
      .attr('stroke-width', 2)
      .attr('d', line as any)
      .attr('stroke', 'steelblue');

    const focus = g.append('g').style('display','none');
    focus.append('circle').attr('r',4.5);
    const tooltip = d3.select(ref.current?.parentElement).append('div')
      .style('position','absolute')
      .style('background','#fff')
      .style('padding','8px')
      .style('box-shadow','0 2px 6px rgba(0,0,0,0.15)')
      .style('border-radius','4px')
      .style('pointer-events','none')
      .style('display','none');

    svg.append('rect')
      .attr('width', width).attr('height', height)
      .attr('transform', `translate(${margin.left},${margin.top})`)
      .style('fill','none').style('pointer-events','all')
      .on('mouseover', () => { focus.style('display', null); tooltip.style('display', null); })
      .on('mouseout', () => { focus.style('display', 'none'); tooltip.style('display', 'none'); })
      .on('mousemove', (event) => {
        const xm = d3.pointer(event as any)[0] - margin.left;
        const date = x.invert(xm);
        const bisect = d3.bisector((d: any) => parseMonth(d.month)!).left;
        const i = bisect(data, date, 1);
        const a = data[i-1];
        const b = data[i];
        const d = b && (date.getTime() - (parseMonth(a.month) as Date).getTime() > (parseMonth(b.month) as Date).getTime() - date.getTime()) ? b : a;
        if (!d) return;
        focus.attr('transform', `translate(${x(parseMonth(d.month) as Date)},${y(d.value)})`);
        tooltip.style('left', (x(parseMonth(d.month) as Date) + margin.left + 20) + 'px')
          .style('top', (y(d.value) + margin.top - 20) + 'px')
          .html(`<strong>${d.month}</strong><div>${d.value.toFixed(2)}</div>`);
      });

    return () => {
      tooltip.remove();
      d3.select(ref.current).selectAll('*').remove();
    };
  }, [data]);

  return (
    <div style={{ position: 'relative' }}>
      <svg ref={ref} />
    </div>
  );
}
