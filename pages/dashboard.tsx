import React, { useEffect, useState } from 'react';
import { supabase } from '../lib/supabaseClient';
import dynamic from 'next/dynamic';

const D3CashflowChart = dynamic(() => import('../components/D3CashflowChart'), { ssr: false });

export default function Dashboard() {
  const [series, setSeries] = useState<{month:string,value:number}[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      setLoading(true);
      const { data, error } = await supabase.from('transactions_by_month').select('*').limit(200);
      if (error) {
        console.error(error);
      } else if (data) {
        setSeries(data.map((r:any)=> ({ month: r.month, value: Number(r.total) })));
      }
      setLoading(false);
    }
    load();
  }, []);

  return (
    <div className="container">
      <h1>Finance Dashboard</h1>
      {loading ? <div>Loading...</div> : <D3CashflowChart data={series} />}
    </div>
  );
}
