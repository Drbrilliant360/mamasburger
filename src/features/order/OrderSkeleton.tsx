import { BackLink } from "@/components/ui/BackLink";
import { Bone, Loading } from "@/components/ui/Skeleton";
import styles from "./OrderPage.module.css";

/** The shape of the order page, so nothing jumps when the order arrives. */
export function OrderSkeleton() {
  return (
    <div className={styles.page}>
      <BackLink href="/">Back to menu</BackLink>
      <Loading label="Loading your order">
        <Bone width="14rem" height="2.25rem" />
        <div className={styles.status}>
          <Bone width="18rem" height="1.75rem" />
          <div className={styles.steps}>
            {["8rem", "6rem", "7rem", "9rem", "6rem"].map((width, i) => (
              <div key={i} className={styles.boneStep}>
                <Bone width="28px" height="28px" />
                <Bone width={width} />
              </div>
            ))}
          </div>
        </div>
        <Bone width="9rem" height="1.5rem" />
        <Bone />
        <Bone width="70%" />
      </Loading>
    </div>
  );
}
