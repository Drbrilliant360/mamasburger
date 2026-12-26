import { Bone, Loading } from "@/components/ui/Skeleton";
import styles from "./Staff.module.css";

export function OrdersSkeleton() {
  return (
    <Loading label="Loading orders">
      <div className={styles.board}>
        {[0, 1, 2].map((i) => (
          <div key={i} className={styles.card}>
            <Bone width="6rem" height="1.75rem" />
            <Bone width="10rem" />
            <Bone />
            <Bone width="60%" />
            <Bone height="3rem" />
          </div>
        ))}
      </div>
    </Loading>
  );
}

export function ItemsSkeleton() {
  return (
    <Loading label="Loading items" className={styles.items}>
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <Bone key={i} height="3rem" />
      ))}
    </Loading>
  );
}
