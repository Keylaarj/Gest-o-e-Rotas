export function SkeletonCards({ count = 3 }) {
  return (
    <div className="grid c3" aria-hidden="true">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="card">
          <div className="sk b" style={{ marginBottom: 16 }} />
          <div className="sk" style={{ width: '65%', height: 22, marginBottom: 12 }} />
          <div className="sk" style={{ width: '40%', height: 16, marginBottom: 16 }} />
          <div className="sk" style={{ width: '90%', height: 14 }} />
          <div className="sk" style={{ width: '80%', height: 14, marginBottom: 18 }} />
          <div className="sk" style={{ width: '100%', height: 40, borderRadius: 10 }} />
        </div>
      ))}
    </div>
  );
}

export function SkeletonTable({ rows = 4, cols = 5 }) {
  return (
    <div className="tw" aria-hidden="true">
      <table>
        <thead>
          <tr>
            {Array.from({ length: cols }).map((_, i) => (
              <th key={i}>
                <div className="sk" style={{ width: '70%', height: 12, margin: 0 }} />
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: rows }).map((_, r) => (
            <tr key={r}>
              {Array.from({ length: cols }).map((_, c) => (
                <td key={c}>
                  <div
                    className="sk"
                    style={{
                      width: c === 0 ? '80%' : c === cols - 1 ? '50%' : '60%',
                      height: 14,
                      margin: 0
                    }}
                  />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
