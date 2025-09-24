import { useEffect, useState } from "react";

export function DiceResultPage(props: any) {
  const { diceResult } = props;
  const [rolls, setRolls] = useState<number[]>([]);
  const [value, setValue] = useState<number>(0);
  const [textResult, setTextResult] = useState<string>('');

  useEffect(() => {
    if (diceResult) {
      setValue(diceResult?.value);
      setRolls(() => {
        return diceResult?.rolls.map((roll: any) => {
          return roll.value;
        })
      });
      if (diceResult?.value > 10) {
        setTextResult('大');
      } else {
        setTextResult('小');
      }
    }
  }, [diceResult])
  return diceResult ? (<div>
    本局结果：<span>{rolls.join('、')}</span> <span>{value}点</span><span>{textResult}</span>
  </div>) : null
};